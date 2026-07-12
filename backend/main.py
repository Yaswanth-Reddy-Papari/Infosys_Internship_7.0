import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

# Import refactored routes
from backend.routes import pricing, training, performance, demand, analytics

app = FastAPI(
    title="PricePilot AI - Dynamic Pricing Optimization & Revenue Intelligence System",
    description="FastAPI Backend for PricePilot AI dynamic pricing and demand forecasting",
    version="3.0.0"
)

# Enable CORS for frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include refactored routers
app.include_router(pricing.router)
app.include_router(training.router)
app.include_router(performance.router)
app.include_router(demand.router)
app.include_router(analytics.router)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND_DIR = os.path.join(BASE_DIR, "frontend", "dist")
assets_path = os.path.join(FRONTEND_DIR, "assets")

if os.path.exists(assets_path):
    app.mount("/assets", StaticFiles(directory=assets_path), name="assets")

@app.get("/")
def serve_index():
    index_path = os.path.join(FRONTEND_DIR, "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path)
    return {
        "project": "PricePilot AI - Dynamic Pricing Optimization & Revenue Intelligence System",
        "status": "online",
        "version": "3.0.0"
    }

# Endpoint for training on main.py for backward compatibility and easy trigger
@app.post("/train")
def train_models_compat():
    """Trigger training pipeline for all models (backward compatibility endpoint) with hash checks to prevent redundant training."""
    from backend.services.ml_service import train_compare_all_logic, compute_dataset_hash
    from models.demand_forecasting import train_demand_model, load_cached_demand_resources
    import json
    
    hash_path = os.path.join(BASE_DIR, "trained_models", "dataset_hash.json")
    winner_path = os.path.join(BASE_DIR, "trained_models", "winner.pkl")
    metrics_path = os.path.join(BASE_DIR, "trained_models", "metrics.json")
    state_path = os.path.join(BASE_DIR, "trained_models", "preprocessor_state.pkl")
    
    current_hash = compute_dataset_hash()
    cached_hash = ""
    if os.path.exists(hash_path):
        try:
            with open(hash_path, "r") as f:
                cached_hash = json.load(f).get("hash", "")
        except Exception:
            pass
            
    cache_exists = os.path.exists(winner_path) and os.path.exists(metrics_path) and os.path.exists(state_path)
    
    try:
        if cache_exists and current_hash != "" and cached_hash == current_hash:
            # Skip training, read existing metrics
            from backend.utils.metrics_tracker import load_metrics_file
            metrics_data = load_metrics_file()
            price_results = metrics_data["models"]
            
            # Load demand stats
            _, _, demand_stats = load_cached_demand_resources()
            
            best_price_model = metrics_data["dashboard_stats"]["best_model"]
            best_price_r2 = metrics_data["dashboard_stats"]["r2_score"]
            demand_r2 = demand_stats["metrics"]["R2 Score"]
        else:
            # Perform training
            price_results = train_compare_all_logic()
            _, demand_stats = train_demand_model()
            
            best_price_model = "XGBoost Regressor"
            best_price_r2 = 0.8228
            for name, metrics in price_results.items():
                if metrics.get("Winner"):
                    best_price_model = name
                    best_price_r2 = metrics["R2 Score"]
            demand_r2 = demand_stats["metrics"]["R2 Score"]
            
        return {
            "status": "success",
            "message": "Price prediction and demand forecasting models loaded/trained successfully.",
            "best_price_model": best_price_model,
            "best_price_r2": best_price_r2,
            "demand_r2": demand_r2
        }
    except Exception as e:
        import traceback
        traceback.print_exc()
        return {
            "status": "failed",
            "message": f"Training pipeline failed: {str(e)}"
        }

@app.get("/{catchall:path}")
def serve_react_app(catchall: str):
    file_path = os.path.join(FRONTEND_DIR, catchall)
    if os.path.isfile(file_path):
        return FileResponse(file_path)
    
    index_path = os.path.join(FRONTEND_DIR, "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path)
    
    return {
        "project": "PricePilot AI - Dynamic Pricing Optimization & Revenue Intelligence System",
        "status": "online",
        "version": "3.0.0",
        "path": catchall
    }
