from app.models.patient import PhysiologicalData

def analyze_anxiety(data: PhysiologicalData):
    """
    Anxiety Detection Algorithm based on physiological vitals.
    Returns the classification and individual vital statuses.
    """
    score = 0
    # Provide sensible defaults if data is missing to prevent TypeErrors
    heart_rate = data.heart_rate or 75
    systolic_bp = data.systolic_bp or 120
    diastolic_bp = data.diastolic_bp or 80
    gsr_value = data.gsr_value or 0.0
    heart_rate_variability = data.heart_rate_variability or 50
    body_temp = data.body_temperature or 98.6
    if body_temp < 50:  # Celsius reading (e.g. sensor / seed data) -> Fahrenheit
        body_temp = body_temp * 9 / 5 + 32

    vital_statuses = {}

    # Heart Rate Scoring (More sensitive)
    if heart_rate > 100: 
        score += 4
        vital_statuses['heart_rate_status'] = "High"
    elif heart_rate > 85: 
        score += 3
        vital_statuses['heart_rate_status'] = "Elevated"
    elif heart_rate > 75: 
        score += 1
        vital_statuses['heart_rate_status'] = "Normal (High End)"
    elif heart_rate < 55: 
        score += 2
        vital_statuses['heart_rate_status'] = "Low"
    else:
        vital_statuses['heart_rate_status'] = "Normal"

    # Blood Pressure Scoring
    if systolic_bp > 150 or diastolic_bp > 95: 
        score += 4
        vital_statuses['blood_pressure_status'] = "High"
    elif systolic_bp > 135 or diastolic_bp > 88: 
        score += 3
        vital_statuses['blood_pressure_status'] = "Elevated"
    elif systolic_bp > 125 or diastolic_bp > 82: 
        score += 2
        vital_statuses['blood_pressure_status'] = "Elevated"
    else:
        vital_statuses['blood_pressure_status'] = "Normal"

    # GSR Scoring (Higher = More Stress)
    if gsr_value > 8.0: 
        score += 4
        vital_statuses['gsr_status'] = "High Stress"
    elif gsr_value > 6.0: 
        score += 3
        vital_statuses['gsr_status'] = "Moderate Stress"
    elif gsr_value > 4.0: 
        score += 2
        vital_statuses['gsr_status'] = "Moderate Stress"
    elif gsr_value > 2.0: 
        score += 1
        vital_statuses['gsr_status'] = "Low Stress"
    else:
        vital_statuses['gsr_status'] = "Normal"

    # Temperature Scoring (Fahrenheit focus)
    if body_temp > 101:
        score += 3
    elif body_temp > 99.5:
        score += 1

    # HRV Scoring (Lower = More Stress)
    if heart_rate_variability < 25: 
        score += 3
    elif heart_rate_variability < 45: 
        score += 2
    elif heart_rate_variability < 60: 
        score += 1

    # Classification (More sensitive thresholds)
    if score >= 7: 
        classification = "HIGH"
    elif score >= 3: 
        classification = "MEDIUM"
    else: 
        classification = "LOW"

    return classification, vital_statuses
