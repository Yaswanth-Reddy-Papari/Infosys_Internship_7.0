import os
import json
from fastapi import APIRouter, BackgroundTasks, HTTPException
from backend.models.training import TrainRequest, TrainStatusResponse
from backend.services.ml_service import train_single_model_logic, train_compare_all_logic, write_training_progress, PROGRESS_PATH

router = APIRouter(prefix="/api")

@router.post("/train")
def api_train_models(payload: TrainRequest, background_tasks: BackgroundTasks):
    """Triggers background model training (fits a single model or sequentially fits all 8 models)."""
    # Initialize status file to running
    if payload.mode == "single":
        model_name = payload.selected_model
        if not model_name:
            raise HTTPException(status_code=400, detail="selected_model parameter required for single model training mode")
        
        write_training_progress(
            status="running",
            current_model=model_name,
            progress_percentage=0.0,
            trained_models=[],
            model_index=0,
            total_models=1,
            start_time=0.0,
            logs=[f"Queued single model fit for: {model_name}"]
        )
        background_tasks.add_task(train_single_model_logic, model_name)
    else:
        # Compare all
        write_training_progress(
            status="running",
            current_model="Preparing Data",
            progress_percentage=0.0,
            trained_models=[],
            model_index=0,
            total_models=8,
            start_time=0.0,
            logs=["Queued sequencing fit comparators queue..."]
        )
        background_tasks.add_task(train_compare_all_logic)
        
    return {"status": "success", "message": f"Training session launched for mode: {payload.mode}"}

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
