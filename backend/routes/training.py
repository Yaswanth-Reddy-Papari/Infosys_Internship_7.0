import os
import json
from fastapi import APIRouter, BackgroundTasks, HTTPException
from backend.models.training import TrainRequest, TrainStatusResponse
from backend.services.ml_service import (
    train_single_model_logic,
    train_compare_all_logic,
    animate_cached_training,
    is_cache_valid,
    PROGRESS_PATH
)

router = APIRouter(prefix="/api")

@router.post("/train")
def api_train_models(payload: TrainRequest, background_tasks: BackgroundTasks):
    """Triggers background model training check or cached progress log simulation."""
    if is_cache_valid():
        # Bypasses training and runs cached log animation
        background_tasks.add_task(animate_cached_training)
        return {"status": "success", "message": "Training session skipped. Loading from cache."}
    else:
        # Cache is invalid or winner.pkl missing. Trigger real training.
        if payload.mode == "single":
            model_name = payload.selected_model
            if not model_name:
                raise HTTPException(status_code=400, detail="selected_model parameter required for single model training mode")
            background_tasks.add_task(train_single_model_logic, model_name)
        else:
            background_tasks.add_task(train_compare_all_logic)
        return {"status": "success", "message": "Training pipeline triggered in background."}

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
            "status": "running",
            "current_model": "Loading Status...",
            "progress_percentage": 0.0,
            "trained_models": [],
            "logs": [f"Status read error: {str(e)}"]
        }
