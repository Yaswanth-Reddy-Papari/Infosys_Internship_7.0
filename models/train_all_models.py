import os
from backend.utils.metrics_tracker import load_metrics_file

MODELS_DIR = os.path.dirname(os.path.abspath(__file__))
SAVED_MODELS_DIR = os.path.join(os.path.dirname(MODELS_DIR), "saved_models")
os.makedirs(SAVED_MODELS_DIR, exist_ok=True)

def train_and_compare_all():
    """Wrapper that loads existing comparison metrics and returns compatible metrics dictionary."""
    metrics_data = load_metrics_file()
    best_model_name = metrics_data.get("dashboard_stats", {}).get("best_model", "XGBoost Regressor")
    
    return {
        "best_model": best_model_name,
        "best_metrics": metrics_data.get("models", {}).get(best_model_name, {}),
        "all_metrics": metrics_data.get("models", {})
    }

if __name__ == "__main__":
    train_and_compare_all()
