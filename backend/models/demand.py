from pydantic import BaseModel, Field

class DemandForecastInput(BaseModel):
    category: str = Field(..., example="cama_mesa_banho")
    month: int = Field(..., ge=1, le=12, example=7, description="Month (1-12)")
    previous_orders: int = Field(..., ge=0, example=200, description="Previous month's order volume")
    price: float = Field(..., gt=0, example=80.0, description="Product price")

class DemandForecastResponse(BaseModel):
    predicted_demand: int
    trend: str
    previous_orders: int
