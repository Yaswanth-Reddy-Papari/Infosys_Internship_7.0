import os
import shutil
import json
from fastapi import APIRouter, HTTPException, UploadFile, File
from backend.models.analytics import RevenueOptimizationInput, RevenueOptimizationResponse
from backend.services.data_service import get_categories, compute_dataset_explorer_stats, _products_cache, DATASET_PATH, ANALYTICS_PATH
from backend.utils.metrics_tracker import load_metrics_file, TRAINED_MODELS_DIR
from backend.utils.category_mapping import resolve_to_portuguese
from models.revenue_optimizer import optimize_revenue

router = APIRouter()

@router.get("/api/dashboard")
def get_dashboard_stats():
    """Returns general overview indicators for the Home Dashboard dynamically from metrics.json and cached data."""
    try:
        metrics_data = load_metrics_file()
        stats = metrics_data["dashboard_stats"].copy()
        
        # Load dataset categories list
        cats = get_categories()
        explorer_stats = compute_dataset_explorer_stats()
        
        # Add enriched business metrics
        stats["total_categories"] = len(cats)
        
        # Average freight & delivery (Extract from explorer continuous features stats)
        avg_freight = 20.0
        avg_delivery = 15.0
        for s in explorer_stats.get("summary_statistics", []):
            if s["feature"] == "freight_value":
                avg_freight = s["mean"]
            elif s["feature"] == "estimated_delivery_days":
                avg_delivery = s["mean"]
                
        stats["average_freight"] = round(avg_freight, 2)
        stats["average_delivery_time"] = round(avg_delivery, 1)
        
        # Top Selling Categories
        stats["top_categories"] = [
            {"category": k, "sales": v}
            for k, v in list(explorer_stats.get("top_categories", {}).items())[:5]
        ]
        
        # Top Products (Get from cached grouped products sorted by total orders)
        sorted_pids = sorted(
            _products_cache.values(),
            key=lambda x: x["total_orders"],
            reverse=True
        )[:5]
        
        stats["top_products"] = [
            {
                "product_id": p["product_id"],
                "product_name": p["product_name"],
                "category": p["category_english"],
                "sales": p["total_orders"],
                "price": round(p["historical_average_price"], 2)
            }
            for p in sorted_pids
        ]
        
        # Monthly Revenue (last 6 months)
        monthly_rev = explorer_stats.get("revenue_trend", {})
        stats["monthly_revenue"] = [
            {"month": k, "revenue": round(v, 2)}
            for k, v in list(monthly_rev.items())[-6:]
        ]
        
        return stats
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to load dashboard metrics: {str(e)}")

@router.get("/api/explorer")
def get_dataset_explorer_stats():
    """Returns EDA profiling, missingness tables, duplicate counts, and histograms for explorer."""
    try:
        stats = compute_dataset_explorer_stats()
        if "error" in stats:
            raise HTTPException(status_code=400, detail=stats["error"])
        return stats
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Dataset profiling failed: {str(e)}")

@router.get("/categories")
def get_categories_list():
    """Returns sorted list of category objects containing both Portuguese and English names."""
    try:
        cats = get_categories()
        return {"categories": cats}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load categories: {str(e)}")

@router.post("/optimize-revenue", response_model=RevenueOptimizationResponse)
def get_optimized_revenue(payload: RevenueOptimizationInput):
    """Optimizes price around base target to maximize predicted category revenue."""
    try:
        results = optimize_revenue(
            category=resolve_to_portuguese(payload.category),
            month=payload.month,
            previous_orders=payload.previous_orders,
            predicted_base_price=payload.price
        )
        return RevenueOptimizationResponse(
            current_price=results["current_price"],
            current_demand=results["current_demand"],
            current_revenue=results["current_revenue"],
            optimized_price=results["optimized_price"],
            optimized_demand=results["optimized_demand"],
            optimized_revenue=results["optimized_revenue"],
            improvement_percentage=results["improvement_percentage"]
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Revenue optimization failed: {str(e)}")

@router.post("/api/upload")
@router.post("/api/dataset/upload")
def upload_dataset(file: UploadFile = File(...)):
    """Uploads a new dataset and replaces the existing final_pricing_dataset.csv without starting training."""
    try:
        # Save file to dataset/final_pricing_dataset.csv
        os.makedirs(os.path.dirname(DATASET_PATH), exist_ok=True)
        with open(DATASET_PATH, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        # Invalidate in-memory caches
        import backend.services.data_service as ds
        ds._explorer_cache.clear()
        ds._products_cache.clear()
        ds._category_products.clear()
        ds._dataset_loaded = False
        
        # Invalidate preprocessing cache
        import backend.services.ml_service as ml
        ml._preprocessed_data_cache = None
        
        # Delete disk stats cache to force regeneration
        if os.path.exists(ANALYTICS_PATH):
            try:
                os.remove(ANALYTICS_PATH)
            except Exception:
                pass
                
        # Re-populate data service caches
        ds.ensure_dataset_loaded()
        
        return {"status": "success", "message": "Dataset uploaded successfully."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Dataset upload failed: {str(e)}")
