from fastapi import APIRouter, HTTPException
from backend.models.demand import DemandForecastInput, DemandForecastResponse
from models.demand_forecasting import forecast_category_demand

router = APIRouter()

@router.post("/forecast-demand", response_model=DemandForecastResponse)
def forecast_demand(payload: DemandForecastInput):
    """Predicts seasonal category demand based on pricing elasticity and historic orders volume."""
    try:
        result = forecast_category_demand(
            category=payload.category,
            month=payload.month,
            previous_orders=payload.previous_orders,
            price=payload.price
        )
        return DemandForecastResponse(
            predicted_demand=result["predicted_demand"],
            trend=result["trend"],
            previous_orders=result["previous_orders"]
        )
    except FileNotFoundError as fnf:
        raise HTTPException(
            status_code=400,
            detail=f"Demand forecasting model not trained: {str(fnf)}"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Demand forecasting failed: {str(e)}")
