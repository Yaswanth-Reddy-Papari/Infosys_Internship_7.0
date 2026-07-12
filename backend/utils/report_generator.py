import csv
from io import BytesIO, StringIO
from datetime import datetime
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

def generate_pdf_report(input_data: dict, prediction_result: dict) -> BytesIO:
    """Generates a professional PDF report containing details, historical metrics, and price predictions."""
    buffer = BytesIO()
    
    # Margins 36 points (0.5 in)
    doc = SimpleDocTemplate(
        buffer, 
        pagesize=letter, 
        rightMargin=36, 
        leftMargin=36, 
        topMargin=36, 
        bottomMargin=36
    )
    
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=20,
        textColor=colors.HexColor('#5b21b6'), # Purple primary branding
        spaceAfter=6
    )
    
    subtitle_style = ParagraphStyle(
        'DocSubTitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        textColor=colors.HexColor('#64748b'),
        spaceAfter=15
    )
    
    section_heading = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=12,
        textColor=colors.HexColor('#1e1b4b'),
        spaceBefore=10,
        spaceAfter=6
    )
    
    body_style = ParagraphStyle(
        'DocBody',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        textColor=colors.HexColor('#334155'),
        spaceAfter=4
    )
    
    bold_body_style = ParagraphStyle(
        'DocBodyBold',
        parent=body_style,
        fontName='Helvetica-Bold'
    )
    
    story = []
    
    # Header & Date
    current_time = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    story.append(Paragraph("PricePilot AI - Product Price Simulation Report", title_style))
    story.append(Paragraph(f"Generated on {current_time} | Platform Version 3.0.0", subtitle_style))
    story.append(Spacer(1, 5))
    
    # 1. Product Context Table
    story.append(Paragraph("Product Context & Overview", section_heading))
    p_name = input_data.get("product_name") or "Simulated Custom Product"
    p_id = input_data.get("product_id") or "N/A (Custom Parameters)"
    p_cat = input_data.get("category") or "General Category"
    
    context_data = [
        [Paragraph("Product Name:", bold_body_style), Paragraph(p_name, body_style)],
        [Paragraph("Product ID Hash:", bold_body_style), Paragraph(p_id, body_style)],
        [Paragraph("English Category:", bold_body_style), Paragraph(p_cat, body_style)]
    ]
    
    context_table = Table(context_data, colWidths=[150, 390])
    context_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f8fafc')),
        ('PADDING', (0,0), (-1,-1), 6),
        ('LINEBELOW', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
    ]))
    story.append(context_table)
    story.append(Spacer(1, 10))
    
    # 2. Prediction results with differences
    story.append(Paragraph("Forecast Output & Prediction Analysis", section_heading))
    
    rec_price = prediction_result.get("recommended_price", 0.0)
    champ = prediction_result.get("champion_model", "Winner Regressor")
    conf = prediction_result.get("confidence", 80.0)
    r2 = prediction_result.get("r2", 0.8)
    inf_time = prediction_result.get("inference_time_ms", 1.0)
    
    dataset_avg = prediction_result.get("dataset_average", 0.0)
    difference = prediction_result.get("difference_value", 0.0)
    diff_sign = "+" if difference >= 0 else ""
    
    pred_data = [
        [Paragraph("Recommended Price:", bold_body_style), Paragraph(f"INR {rec_price:,.2f}", bold_body_style)],
        [Paragraph("Historical Baseline Price:", body_style), Paragraph(f"INR {dataset_avg:,.2f}", body_style)],
        [Paragraph("Difference from Baseline:", body_style), Paragraph(f"{diff_sign}INR {difference:,.2f}", bold_body_style)],
        [Paragraph("Champion ML Model:", body_style), Paragraph(champ, body_style)],
        [Paragraph("R2 Accuracy Score:", body_style), Paragraph(f"{conf:.1f}% (R2 = {r2:.4f})", body_style)],
        [Paragraph("Prediction Latency:", body_style), Paragraph(f"{inf_time:.2f} ms", body_style)]
    ]
    
    pred_table = Table(pred_data, colWidths=[200, 340])
    pred_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#f5f3ff')), # Purple highlight for recommended price
        ('PADDING', (0,0), (-1,-1), 6),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('LINEBELOW', (0,0), (-1,-1), 0.5, colors.HexColor('#e2e8f0')),
    ]))
    story.append(pred_table)
    story.append(Spacer(1, 10))
    
    # 3. Historical statistics from dataset (if selected)
    if p_id != "N/A (Custom Parameters)":
        story.append(Paragraph("Historical Marketplace Statistics (Olist Dataset)", section_heading))
        hist_min = prediction_result.get("historical_min_price", 0.0)
        hist_max = prediction_result.get("historical_max_price", 0.0)
        hist_orders = prediction_result.get("total_orders", 0)
        hist_deliv = prediction_result.get("avg_delivery_days", 15.0)
        
        hist_data = [
            [Paragraph("Historical Min Price:", body_style), Paragraph(f"INR {hist_min:,.2f}", body_style)],
            [Paragraph("Historical Max Price:", body_style), Paragraph(f"INR {hist_max:,.2f}", body_style)],
            [Paragraph("Total Dataset Orders:", body_style), Paragraph(f"{hist_orders} orders", body_style)],
            [Paragraph("Avg Delivery Duration:", body_style), Paragraph(f"{hist_deliv:.1f} days", body_style)]
        ]
        hist_table = Table(hist_data, colWidths=[200, 340])
        hist_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#ecfdf5')), # Emerald clean look
            ('PADDING', (0,0), (-1,-1), 6),
            ('LINEBELOW', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
        ]))
        story.append(hist_table)
        story.append(Spacer(1, 10))
        
    # 4. Input Simulator Features
    story.append(Paragraph("Selected Simulation Constraints (Features)", section_heading))
    spec_data = [
        [Paragraph("Simulator Feature", bold_body_style), Paragraph("Configured Value", bold_body_style)],
        [Paragraph("Product Weight (grams):", body_style), Paragraph(f"{float(input_data.get('weight', 0)):,.1f} g", body_style)],
        [Paragraph("Dimensions (L x H x W):", body_style), Paragraph(f"{float(input_data.get('length', 0)):,.1f} x {float(input_data.get('height', 0)):,.1f} x {float(input_data.get('width', 0)):,.1f} cm", body_style)],
        [Paragraph("Configured Freight Cost:", body_style), Paragraph(f"INR {float(input_data.get('freight', 0)):,.2f}", body_style)],
        [Paragraph("Photos Count:", body_style), Paragraph(str(int(input_data.get("photos", 1))), body_style)],
        [Paragraph("Product Name Length:", body_style), Paragraph(f"{int(input_data.get('name_length', 0))} chars", body_style)],
        [Paragraph("Product Description Length:", body_style), Paragraph(f"{int(input_data.get('description_length', 0))} chars", body_style)]
    ]
    
    spec_table = Table(spec_data, colWidths=[200, 340])
    spec_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#f8fafc')),
        ('PADDING', (0,0), (-1,-1), 5),
        ('LINEBELOW', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
    ]))
    story.append(spec_table)
    story.append(Spacer(1, 10))
    
    # 5. Model Comparison Matrix (if in compare mode)
    comp_table_data = prediction_result.get("comparison_table")
    if comp_table_data:
        story.append(Paragraph("Model Comparison Matrix", section_heading))
        table_rows = [
            [
                Paragraph("Model", bold_body_style),
                Paragraph("Predicted Price", bold_body_style),
                Paragraph("R² Score", bold_body_style),
                Paragraph("RMSE", bold_body_style),
                Paragraph("MAE", bold_body_style),
                Paragraph("Latency (ms)", bold_body_style)
            ]
        ]
        for row in comp_table_data:
            table_rows.append([
                Paragraph(row["model_name"].replace(" Regressor", "").replace(" Regression", ""), body_style),
                Paragraph(f"INR {row['predicted_price']:,.2f}", body_style),
                Paragraph(f"{row['r2_score']:.4f}", body_style),
                Paragraph(f"{row['rmse']:.2f}", body_style),
                Paragraph(f"{row['mae']:.2f}", body_style),
                Paragraph(f"{row['prediction_time_ms']:.2f} ms", body_style)
            ])
        comp_table = Table(table_rows, colWidths=[140, 100, 75, 75, 75, 75])
        comp_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#e0e7ff')),
            ('PADDING', (0,0), (-1,-1), 4),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
        ]))
        story.append(comp_table)
        story.append(Spacer(1, 10))

    # 6. Explanations / Decision Rules
    explanations = prediction_result.get("explanations", [])
    if explanations:
        story.append(Paragraph("Model Prediction Explanations (Feature Weights)", section_heading))
        for exp in explanations:
            story.append(Paragraph(f"• {exp}", body_style))
            
    doc.build(story)
    buffer.seek(0)
    return buffer

def generate_csv_report(input_data: dict, prediction_result: dict) -> str:
    """Generates a plain-text CSV report of simulation specifications and predictions."""
    output = StringIO()
    writer = csv.writer(output)
    
    current_time = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    writer.writerow(["Report Component", "Metric Name", "Value"])
    writer.writerow(["Metadata", "Report Generated Time", current_time])
    writer.writerow(["Metadata", "Product Name", input_data.get("product_name") or "Simulated Custom Product"])
    writer.writerow(["Metadata", "Product ID Hash", input_data.get("product_id") or "N/A"])
    writer.writerow(["Metadata", "English Category", input_data.get("category", "unknown")])
    
    # Predictions
    rec_price = prediction_result.get("recommended_price", 0.0)
    dataset_avg = prediction_result.get("dataset_average", 0.0)
    difference = prediction_result.get("difference_value", 0.0)
    champ = prediction_result.get("champion_model", "Winner Regressor")
    conf = prediction_result.get("confidence", 80.0)
    r2 = prediction_result.get("r2", 0.8)
    inf_time = prediction_result.get("inference_time_ms", 1.0)
    
    writer.writerow(["ML Prediction", "Forecasted Recommended Price (INR)", f"{rec_price:.2f}"])
    writer.writerow(["ML Prediction", "Historical Baseline Price (INR)", f"{dataset_avg:.2f}"])
    writer.writerow(["ML Prediction", "Baseline Price Difference (INR)", f"{difference:.2f}"])
    writer.writerow(["ML Prediction", "Predictive Algorithm Used", champ])
    writer.writerow(["ML Prediction", "Model Confidence Percentage", f"{conf:.1f}%"])
    writer.writerow(["ML Prediction", "R2 Score Accuracy", f"{r2:.5f}"])
    writer.writerow(["ML Prediction", "Inference Latency", f"{inf_time:.2f} ms"])
    
    # Historical stats
    if input_data.get("product_id"):
        writer.writerow(["Historical Statistics", "Historical Min Price", prediction_result.get("historical_min_price", 0.0)])
        writer.writerow(["Historical Statistics", "Historical Max Price", prediction_result.get("historical_max_price", 0.0)])
        writer.writerow(["Historical Statistics", "Total Orders", prediction_result.get("total_orders", 0)])
        writer.writerow(["Historical Statistics", "Avg Delivery Days", prediction_result.get("avg_delivery_days", 15.0)])
        
    # Input Simulator Parameters
    writer.writerow(["Simulation Features", "Product Weight (g)", input_data.get("weight", 0)])
    writer.writerow(["Simulation Features", "Length (cm)", input_data.get("length", 0)])
    writer.writerow(["Simulation Features", "Height (cm)", input_data.get("height", 0)])
    writer.writerow(["Simulation Features", "Width (cm)", input_data.get("width", 0)])
    writer.writerow(["Simulation Features", "Freight Cost (INR)", input_data.get("freight", 0)])
    writer.writerow(["Simulation Features", "Photos Quantity", input_data.get("photos", 1)])
    writer.writerow(["Simulation Features", "Name Length (chars)", input_data.get("name_length", 0)])
    writer.writerow(["Simulation Features", "Description Length (chars)", input_data.get("description_length", 0)])
    
    # Explanations
    for idx, exp in enumerate(prediction_result.get("explanations", [])):
        writer.writerow(["Model Explanations", f"Explanations Rule {idx+1}", exp])
        
    # Model Comparison Table (if in compare mode)
    comp_table_data = prediction_result.get("comparison_table")
    if comp_table_data:
        writer.writerow([])
        writer.writerow(["Model Comparison Table", "Model Name", "Predicted Price (INR)", "R2 Score", "RMSE", "MAE", "Latency (ms)"])
        for row in comp_table_data:
            writer.writerow([
                "Model Comparison Table",
                row["model_name"],
                f"{row['predicted_price']:.2f}",
                f"{row['r2_score']:.5f}",
                f"{row['rmse']:.4f}",
                f"{row['mae']:.4f}",
                f"{row['prediction_time_ms']:.2f}"
            ])
            
    return output.getvalue()
