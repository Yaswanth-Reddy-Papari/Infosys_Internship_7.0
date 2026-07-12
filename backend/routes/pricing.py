import io
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse
from typing import List, Optional
from backend.models.pricing import PredictInput, PricePredictionResponse, ProductDetailsResponse
from backend.services.ml_service import run_pricing_prediction
from backend.services.data_service import search_products, get_product_details
from backend.utils.report_generator import generate_pdf_report, generate_csv_report
from backend.utils.category_mapping import resolve_to_portuguese

router = APIRouter(prefix="/api")

@router.get("/products/search", response_model=List[ProductDetailsResponse])
def api_search_products(
    category: str = Query("", description="English or Portuguese category name"),
    query: str = Query("", description="Search characters prefix")
):
    """Searches and suggests products dynamically from Olist matching the category constraints."""
    try:
        results = search_products(category_name=category, query=query)
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Search failed: {str(e)}")

@router.get("/products/detail", response_model=ProductDetailsResponse)
def api_get_product_detail(product_id: str = Query(..., description="Unique product hash identifier")):
    """Fetches Olist historical details and auto-fill feature values for a selected product ID."""
    try:
        details = get_product_details(product_id=product_id)
        return details
    except KeyError as ke:
        raise HTTPException(status_code=404, detail=str(ke))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load product details: {str(e)}")

@router.post("/predict", response_model=PricePredictionResponse)
def api_predict_price(payload: PredictInput):
    """Predicts optimal retail price using the selected model(s) and simulator inputs."""
    try:
        input_data = {
            "product_category_name": resolve_to_portuguese(payload.category),
            "freight_value": float(payload.freight),
            "product_weight_g": float(payload.weight),
            "product_length_cm": float(payload.length),
            "product_height_cm": float(payload.height),
            "product_width_cm": float(payload.width),
            "product_photos_qty": int(payload.photos),
            "product_name_length": int(payload.name_length),
            "product_description_length": int(payload.description_length)
        }
        
        result = run_pricing_prediction(
            input_data=input_data,
            mode=payload.mode,
            selected_model_name=payload.selected_model
        )
        
        # Calculate comparison baseline
        from backend.services.ml_service import load_preprocessor_state
        state = load_preprocessor_state()
        cat_stats = state.get("cat_stats", {})
        portuguese_cat = resolve_to_portuguese(payload.category)
        
        dataset_avg = 52.30 # Default global baseline fallback
        if portuguese_cat in cat_stats:
            dataset_avg = cat_stats[portuguese_cat]["cat_price_mean"]
        elif state.get("global_stats"):
            dataset_avg = state["global_stats"]["cat_price_mean"]
            
        # If product_id is provided, override with actual product average
        if payload.product_id:
            try:
                p_details = get_product_details(payload.product_id)
                dataset_avg = p_details["historical_average_price"]
            except Exception:
                pass
                
        # Populate simulator fields
        result["dataset_average"] = round(dataset_avg, 2)
        result["difference_value"] = round(result["recommended_price"] - dataset_avg, 2)
        result["quality_status"] = "High Confidence" if result["r2"] > 0.80 else "Standard Confidence"
        
        return result
    except FileNotFoundError as fnf:
        raise HTTPException(status_code=400, detail=str(fnf))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

@router.get("/download")
def api_download_report(
    category: str,
    weight: float,
    length: float,
    height: float,
    width: float,
    freight: float,
    photos: int,
    name_length: int,
    description_length: int,
    product_id: Optional[str] = None,
    product_name: Optional[str] = None,
    mode: str = "best",
    selected_model: str = "",
    format: str = Query("pdf", pattern="^(pdf|csv)$")
):
    """Generates and streams a downloadable PDF or CSV simulation summary report."""
    try:
        input_data = {
            "category": category,
            "weight": weight,
            "length": length,
            "height": height,
            "width": width,
            "freight": freight,
            "photos": photos,
            "name_length": name_length,
            "description_length": description_length,
            "product_id": product_id,
            "product_name": product_name or (f"Product {product_id[:8]}" if product_id else "Simulated Item"),
            "mode": mode,
            "selected_model": selected_model
        }
        
        # Get forecast values using chosen model/mode
        pred_dict = {
            "product_category_name": resolve_to_portuguese(category),
            "freight_value": freight,
            "product_weight_g": weight,
            "product_length_cm": length,
            "product_height_cm": height,
            "product_width_cm": width,
            "product_photos_qty": photos,
            "product_name_length": name_length,
            "product_description_length": description_length
        }
        prediction_result = run_pricing_prediction(
            pred_dict, 
            mode=mode, 
            selected_model_name=selected_model
        )
        
        # Add detailed stats into prediction_result for reporting
        from backend.services.ml_service import load_preprocessor_state
        state = load_preprocessor_state()
        cat_stats = state.get("cat_stats", {})
        portuguese_cat = resolve_to_portuguese(category)
        
        dataset_avg = 52.30
        if portuguese_cat in cat_stats:
            dataset_avg = cat_stats[portuguese_cat]["cat_price_mean"]
            
        if product_id:
            try:
                p_details = get_product_details(product_id)
                dataset_avg = p_details["historical_average_price"]
                # Append other stats to result dict for PDF consumption
                prediction_result["historical_min_price"] = p_details["historical_min_price"]
                prediction_result["historical_max_price"] = p_details["historical_max_price"]
                prediction_result["total_orders"] = p_details["total_orders"]
                prediction_result["avg_delivery_days"] = p_details["avg_delivery_days"]
            except Exception:
                pass
                
        prediction_result["dataset_average"] = dataset_avg
        prediction_result["difference_value"] = prediction_result["recommended_price"] - dataset_avg
        
        if format == "pdf":
            pdf_buffer = generate_pdf_report(input_data, prediction_result)
            filename_cat = category.replace(" ", "_").lower()
            return StreamingResponse(
                pdf_buffer,
                media_type="application/pdf",
                headers={"Content-Disposition": f"attachment; filename=pricepilot_report_{filename_cat}.pdf"}
            )
        else:
            csv_content = generate_csv_report(input_data, prediction_result)
            filename_cat = category.replace(" ", "_").lower()
            return StreamingResponse(
                io.StringIO(csv_content),
                media_type="text/csv",
                headers={"Content-Disposition": f"attachment; filename=pricepilot_report_{filename_cat}.csv"}
            )
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to generate download report: {str(e)}")
