import os
import joblib
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score

MODELS_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(MODELS_DIR)

# Global caches for demand forecasting resources
_cached_demand_model = None
_cached_demand_encoder = None
_cached_demand_stats = None
_cached_demand_mtimes = {}

def create_demand_dataset():
    """Aggregates transactional data to construct the monthly category demand dataset."""
    dataset_path = os.path.join(PROJECT_ROOT, "dataset", "final_pricing_dataset.csv")
    if not os.path.exists(dataset_path):
        from models.preprocessing import merge_and_save_data
        df = merge_and_save_data()
    else:
        df = pd.read_csv(dataset_path)

    print("Aggregating category-monthly demand data...")
    # Convert timestamp to datetime
    df["order_purchase_timestamp"] = pd.to_datetime(df["order_purchase_timestamp"])
    df["year"] = df["order_purchase_timestamp"].dt.year
    df["month"] = df["order_purchase_timestamp"].dt.month
    
    # Group by category, year, month to calculate demand (count) and average price
    df["product_category_name"] = df["product_category_name"].fillna("unknown")
    demand_df = df.groupby(["product_category_name", "year", "month"]).agg({
        "order_id": "count",
        "price": "mean"
    }).reset_index()
    
    demand_df.columns = ["product_category_name", "year", "month", "demand", "price"]
    
    # Sort to compute lag feature properly
    demand_df = demand_df.sort_values(by=["product_category_name", "year", "month"]).reset_index(drop=True)
    
    # Compute lag-1 demand feature: previous_orders
    demand_df["previous_orders"] = demand_df.groupby("product_category_name")["demand"].shift(1)
    
    # Handle NaNs in previous_orders (first months of sales) by filling with median demand of the category
    cat_medians = demand_df.groupby("product_category_name")["demand"].median().to_dict()
    demand_df["previous_orders"] = demand_df.apply(
        lambda row: row["previous_orders"] if not pd.isna(row["previous_orders"]) else cat_medians.get(row["product_category_name"], 1),
        axis=1
    )
    
    # Save the aggregated demand dataset to dataset folder
    demand_dataset_path = os.path.join(PROJECT_ROOT, "dataset", "category_monthly_demand.csv")
    demand_df.to_csv(demand_dataset_path, index=False)
    print(f"Demand dataset created with shape: {demand_df.shape}. Saved to {demand_dataset_path}")
    
    return demand_df

def train_demand_model():
    """Trains the RandomForestRegressor demand model and saves weights/encoders."""
    df = create_demand_dataset()
    
    # Label encode product_category_name
    encoder = LabelEncoder()
    df["product_category_encoded"] = encoder.fit_transform(df["product_category_name"])
    
    # Save encoder and classes
    encoder_path = os.path.join(MODELS_DIR, "demand_encoder.pkl")
    joblib.dump(encoder, encoder_path)
    
    # Define features and target
    features = ["product_category_encoded", "month", "previous_orders", "price"]
    target = "demand"
    
    X = df[features]
    y = df[target]
    
    # Train-test split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    print("Training Demand Forecasting model (RandomForestRegressor)...")
    model = RandomForestRegressor(n_estimators=100, random_state=42, n_jobs=-1)
    model.fit(X_train, y_train)
    
    # Evaluate
    predictions = model.predict(X_test)
    
    mse = mean_squared_error(y_test, predictions)
    rmse = np.sqrt(mse)
    mae = mean_absolute_error(y_test, predictions)
    r2 = r2_score(y_test, predictions)
    
    print("\n============================")
    print("DEMAND FORECASTING (RANDOM FOREST)")
    print("============================")
    print(f"MSE: {mse:.4f}")
    print(f"RMSE: {rmse:.4f}")
    print(f"MAE: {mae:.4f}")
    print(f"R2 SCORE: {r2:.4f}")
    
    # Save model
    model_path = os.path.join(MODELS_DIR, "demand_model.pkl")
    joblib.dump(model, model_path)
    print(f"Demand forecasting model saved to {model_path}\n")
    
    # Store metrics and category reference information for dashboard/APIs
    cat_avg_demand = df.groupby("product_category_name")["demand"].mean().to_dict()
    cat_last_demand = df.groupby("product_category_name")["demand"].last().to_dict()
    cat_avg_price = df.groupby("product_category_name")["price"].mean().to_dict()
    
    stats = {
        "cat_avg_demand": cat_avg_demand,
        "cat_last_demand": cat_last_demand,
        "cat_avg_price": cat_avg_price,
        "metrics": {
            "MSE": float(mse),
            "RMSE": float(rmse),
            "MAE": float(mae),
            "R2 Score": float(r2)
        }
    }
    joblib.dump(stats, os.path.join(MODELS_DIR, "demand_stats.pkl"))
    
    return model, stats

def load_cached_demand_resources() -> tuple:
    """Retrieves cached demand model resources from memory, or loads from disk if modified/not cached."""
    global _cached_demand_model, _cached_demand_encoder, _cached_demand_stats, _cached_demand_mtimes
    model_path = os.path.join(MODELS_DIR, "demand_model.pkl")
    encoder_path = os.path.join(MODELS_DIR, "demand_encoder.pkl")
    stats_path = os.path.join(MODELS_DIR, "demand_stats.pkl")
    
    if not (os.path.exists(model_path) and os.path.exists(encoder_path) and os.path.exists(stats_path)):
        raise FileNotFoundError("Demand forecasting models are not trained yet.")
        
    try:
        mtime_model = os.path.getmtime(model_path)
        mtime_encoder = os.path.getmtime(encoder_path)
        mtime_stats = os.path.getmtime(stats_path)
        
        if (_cached_demand_model is not None and 
            _cached_demand_mtimes.get(model_path) == mtime_model and
            _cached_demand_mtimes.get(encoder_path) == mtime_encoder and
            _cached_demand_mtimes.get(stats_path) == mtime_stats):
            return _cached_demand_model, _cached_demand_encoder, _cached_demand_stats
            
        _cached_demand_model = joblib.load(model_path)
        _cached_demand_encoder = joblib.load(encoder_path)
        _cached_demand_stats = joblib.load(stats_path)
        _cached_demand_mtimes[model_path] = mtime_model
        _cached_demand_mtimes[encoder_path] = mtime_encoder
        _cached_demand_mtimes[stats_path] = mtime_stats
    except Exception:
        # Fallback load without caching if error occurs
        return joblib.load(model_path), joblib.load(encoder_path), joblib.load(stats_path)
        
    return _cached_demand_model, _cached_demand_encoder, _cached_demand_stats

def forecast_category_demand(category: str, month: int, previous_orders: int, price: float) -> dict:
    """Predicts seasonal category demand using memory cached demand forecasting models (Never Retrains)."""
    # Load demand forecasting resources using high speed cache
    model, encoder, stats = load_cached_demand_resources()
    
    # Check if category is known
    known_cats = set(encoder.classes_)
    if category not in known_cats:
        category_mapped = "unknown"
        if "unknown" not in known_cats:
            encoder.classes_ = np.append(encoder.classes_, "unknown")
    else:
        category_mapped = category
        
    encoded_cat = encoder.transform([category_mapped])[0]
    
    # Input format: [encoded_cat, month, previous_orders, price]
    X_inf = pd.DataFrame([{
        "product_category_encoded": encoded_cat,
        "month": int(month),
        "previous_orders": float(previous_orders),
        "price": float(price)
    }])
    
    predicted_demand = float(model.predict(X_inf)[0])
    
    # Calculate trend: compare predicted demand to previous month's orders
    if predicted_demand > previous_orders:
        trend = "Increasing"
    elif predicted_demand < previous_orders:
        trend = "Decreasing"
    else:
        trend = "Stable"
        
    return {
        "predicted_demand": int(round(predicted_demand)),
        "trend": trend,
        "previous_orders": previous_orders
    }

if __name__ == "__main__":
    train_demand_model()
