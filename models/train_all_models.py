import os
from backend.services.ml_service import train_compare_all_logic, load_metrics_file

MODELS_DIR = os.path.dirname(os.path.abspath(__file__))
SAVED_MODELS_DIR = os.path.join(os.path.dirname(MODELS_DIR), "saved_models")
os.makedirs(SAVED_MODELS_DIR, exist_ok=True)

METRICS_PATH = os.path.join(SAVED_MODELS_DIR, "metrics_comparison.json")

def train_and_compare_all():
    """Wrapper that runs the comparison pipeline and returns compatible metrics dictionary."""
    train_compare_all_logic()
    metrics_data = load_metrics_file()
    
    # Map back to old metrics names for backward compatibility if any router uses it
    best_model_name = metrics_data["dashboard_stats"]["best_model"]
    
    return {
        "best_model": best_model_name,
        "best_metrics": metrics_data["models"].get(best_model_name, {}),
        "all_metrics": metrics_data["models"]
    }

if __name__ == "__main__":
    train_and_compare_all()
