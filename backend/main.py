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
    """Trigger training pipeline check for all models (compatibility endpoint)."""
    from backend.services.ml_service import is_cache_valid, load_cached_models, train_compare_all_logic
    from models.demand_forecasting import train_demand_model, load_cached_demand_resources
    from backend.utils.metrics_tracker import load_metrics_file
    import json
    
    try:
        # Check if cache is valid
        if is_cache_valid():
            # Load cache instantly
            cached = load_cached_models()
            metrics_data = cached.get("metrics", load_metrics_file())
            best_price_model = metrics_data.get("dashboard_stats", {}).get("best_model", "XGBoost Regressor")
            best_price_r2 = metrics_data.get("dashboard_stats", {}).get("r2_score", 0.8228)
            
            try:
                _, _, demand_stats = load_cached_demand_resources()
                demand_r2 = demand_stats["metrics"]["R2 Score"]
            except Exception:
                # If demand model is missing, train it once
                _, demand_stats = train_demand_model()
                demand_r2 = demand_stats["metrics"]["R2 Score"]
        else:
            # Hash changed or winner.pkl missing. Run training
            train_compare_all_logic()
            _, demand_stats = train_demand_model()
            
            metrics_data = load_metrics_file()
            best_price_model = metrics_data["dashboard_stats"]["best_model"]
            best_price_r2 = metrics_data["dashboard_stats"]["r2_score"]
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
            "message": f"Training check failed: {str(e)}"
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
