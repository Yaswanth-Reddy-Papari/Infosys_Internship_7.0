import os
import json
import joblib
from fastapi import APIRouter, HTTPException
from backend.models.training import TrainRequest
from backend.services.ml_service import (
    TRAINED_MODELS_DIR,
    PROGRESS_PATH,
    load_cached_models,
    load_preprocessor_state
)
from backend.utils.metrics_tracker import load_metrics_file

router = APIRouter(prefix="/api")

@router.post("/train")
def api_train_models(payload: TrainRequest):
    """Checks files, loads cached models, and returns success immediately. Never trains."""
    winner_path = os.path.join(TRAINED_MODELS_DIR, "winner.pkl")
    metrics_path = os.path.join(TRAINED_MODELS_DIR, "metrics.json")
    state_path = os.path.join(TRAINED_MODELS_DIR, "preprocessor_state.pkl")
    
    if not (os.path.exists(winner_path) and os.path.exists(metrics_path) and os.path.exists(state_path)):
        # Write failed status to progress so UI knows it failed
        progress_data = {
            "status": "failed",
            "current_model": "None",
            "progress_percentage": 0.0,
            "trained_models": [],
            "logs": ["No trained model found. Please train locally and upload trained models."]
        }
        try:
            with open(PROGRESS_PATH, "w") as f:
                json.dump(progress_data, f, indent=4)
        except Exception:
            pass
        raise HTTPException(
            status_code=400,
            detail="No trained model found. Please train locally and upload trained models."
        )
        
    try:
        # Load winner.pkl, load metrics.json, load preprocessor_state.pkl to verify
        joblib.load(winner_path)
        metrics_data = load_metrics_file()
        load_preprocessor_state()
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to load cached model files: {str(e)}"
        )
        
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
        "logs": ["Models loaded successfully from cache."]
    }
    try:
        with open(PROGRESS_PATH, "w") as f:
            json.dump(progress_data, f, indent=4)
    except Exception:
        pass
        
    return {"status": "success", "message": "Models loaded successfully from cache."}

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
