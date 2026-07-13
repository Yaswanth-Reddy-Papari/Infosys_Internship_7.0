import os
import json
import time
import joblib
from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from backend.models.training import TrainRequest
from backend.services.ml_service import (
    TRAINED_MODELS_DIR,
    PROGRESS_PATH,
    ensure_cached_files_copied,
    is_cache_valid,
    load_cached_models,
    load_preprocessor_state
)
from backend.utils.metrics_tracker import load_metrics_file

router = APIRouter(prefix="/api")

@router.post("/train")
def api_train_models(payload: TrainRequest):
    """Checks dataset hash; skips training if matches cached hash, otherwise triggers sequential model training."""
    from backend.services.ml_service import (
        compute_dataset_hash,
        get_winner_model_filename,
        get_cached_model,
        load_preprocessor_state,
        HASH_PATH
    )
    from models.train_all_models import train_and_compare_all
    
    # Ensure cached files are copied if they exist
    ensure_cached_files_copied()
    
    # Calculate dataset hash
    current_hash = compute_dataset_hash()
    
    # Read cached hash
    cached_hash = ""
    if os.path.exists(HASH_PATH):
        try:
            with open(HASH_PATH, "r") as f:
                cached_hash = json.load(f).get("hash", "")
        except Exception:
            pass
            
    # Check if cache is valid in general
    cache_valid = is_cache_valid()
    
    if current_hash == cached_hash and cache_valid:
        print("[PricePilot Route] Dataset hash matches cached hash. Skipping training.")
        metrics_data = load_metrics_file()
        
        # Enforce response delay within 1-3 seconds (e.g. 1.5 seconds)
        time.sleep(1.5)
        
        # Write completed status to progress path for UI polling success
        trained_list = []
        for m_name, m_val in metrics_data.get("models", {}).items():
            trained_list.append({
                "model": m_name,
                "status": "completed",
                "time": m_val.get("Train Time", 0.0),
                "r2": m_val.get("R2 Score", 0.0)
            })
            
        progress_data = {
            "status": "completed",
            "current_model": "None",
            "progress_percentage": 100.0,
            "trained_models": trained_list,
            "logs": ["Dataset hash matches. Models loaded successfully from cache."]
        }
        try:
            with open(PROGRESS_PATH, "w") as f:
                json.dump(progress_data, f, indent=4)
        except Exception:
            pass
            
        # Unload any model after check to free RAM
        from backend.services.ml_service import clear_model_cache
        clear_model_cache()
        
        best_model = metrics_data.get("dashboard_stats", {}).get("best_model", "XGBoost Regressor")
        best_metrics = metrics_data.get("models", {}).get(best_model, {})
        return {
            "status": "success",
            "message": "Already trained. Loaded cached metrics and models.",
            "best_model": best_model,
            "best_metrics": best_metrics
        }
    else:
        print("[PricePilot Route] Dataset changed or cache invalid. Starting sequential training pipeline...")
        # Write initial running status
        progress_data = {
            "status": "running",
            "current_model": "Initializing",
            "progress_percentage": 10.0,
            "trained_models": [],
            "logs": ["Dataset changed. Triggering sequential model fitting..."]
        }
        try:
            with open(PROGRESS_PATH, "w") as f:
                json.dump(progress_data, f, indent=4)
        except Exception:
            pass
            
        try:
            results = train_and_compare_all()
            
            # Write final completed status
            metrics_data = load_metrics_file()
            trained_list = []
            for m_name, m_val in metrics_data.get("models", {}).items():
                trained_list.append({
                    "model": m_name,
                    "status": "completed",
                    "time": m_val.get("Train Time", 0.0),
                    "r2": m_val.get("R2 Score", 0.0)
                })
                
            progress_data = {
                "status": "completed",
                "current_model": "None",
                "progress_percentage": 100.0,
                "trained_models": trained_list,
                "logs": ["Models trained successfully from scratch."]
            }
            try:
                with open(PROGRESS_PATH, "w") as f:
                    json.dump(progress_data, f, indent=4)
            except Exception:
                pass
                
            # Clear caches to free RAM
            from backend.services.ml_service import clear_model_cache
            clear_model_cache()
            
            return {
                "status": "success",
                "message": "Models trained successfully.",
                "best_model": results["best_model"],
                "best_metrics": results["best_metrics"]
            }
        except Exception as e:
            # Update progress status so UI status remains clean
            progress_data = {
                "status": "failed",
                "current_model": "None",
                "progress_percentage": 0.0,
                "trained_models": [],
                "logs": [f"Training failed: {str(e)}"]
            }
            try:
                with open(PROGRESS_PATH, "w") as f:
                    json.dump(progress_data, f, indent=4)
            except Exception:
                pass
            raise HTTPException(status_code=500, detail=f"Training pipeline execution failed: {str(e)}")

@router.get("/train/status")
def api_get_train_status():
    """Polls the status of the live background training queue."""
    if not os.path.exists(PROGRESS_PATH):
        return {
            "status": "idle",
            "current_model": "None",
            "progress_percentage": 0.0,
            "trained_models": [],
            "logs": []
        }
    try:
        with open(PROGRESS_PATH, "r") as f:
            return json.load(f)
    except Exception as e:
        return {
            "status": "idle",
            "current_model": "None",
            "progress_percentage": 0.0,
            "trained_models": [],
            "logs": [f"Status read error: {str(e)}"]
        }
