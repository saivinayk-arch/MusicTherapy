from fastapi import APIRouter, Depends, HTTPException
from typing import Literal, Optional
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.utils.database import get_db
from app.models.patient import Patient, TherapySession, AnxietyLevel, PhysiologicalData, SessionTrack
from app.services.anxiety_detection import analyze_anxiety
from app.services.music_recommendation import get_music_recommendations, should_recommend_foot_massage, get_specialist_recommendations
import random

router = APIRouter()

@router.post("/start")
def start_therapy_session(patient_id: str, db: Session = Depends(get_db)):
    # 1. Provide a specific patient
    patient = db.query(Patient).filter(Patient.patient_id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    # Get the LATEST physiological data explicitly by timestamp
    latest_data = db.query(PhysiologicalData).filter(
        PhysiologicalData.patient_id == patient.id
    ).order_by(PhysiologicalData.timestamp.desc()).first()
    
    if not latest_data:
        raise HTTPException(status_code=400, detail="No physiological data found. Please record vitals first.")
        
    # 2. Use Anxiety Detection algorithm
    anxiety_level, vital_statuses = analyze_anxiety(latest_data)
    
    # 3. Create Session DB Entry
    session_id_str = f"SES{random.randint(10000000, 99999999)}"
    foot_recommended = should_recommend_foot_massage(patient, anxiety_level, latest_data)
    
    new_session = TherapySession(
        session_id=session_id_str,
        patient_id=patient.id,
        initial_anxiety=AnxietyLevel(anxiety_level) if anxiety_level in [e.value for e in AnxietyLevel] else AnxietyLevel.LOW,
        foot_massage_recommended=foot_recommended
    )
    db.add(new_session)
    db.commit()
    db.refresh(new_session)
    
    # 4. Fetch Music Recommendations
    tracks = get_music_recommendations(patient, anxiety_level)
    
    # Save tracks to session for persistence
    for idx, track in enumerate(tracks):
        if not track.get('spotify_track_id'):
            continue
        db.add(SessionTrack(
            session_id=new_session.id,
            spotify_track_id=track['spotify_track_id'],
            play_order=idx + 1
        ))
    db.commit()
    
    # 5. Get Specialists if High Risk
    specialists = get_specialist_recommendations() if anxiety_level == "HIGH" else []
    
    # 6. Build Therapy Plan
    therapy_plan = "THERAPY PLAN:\n1. MUSIC THERAPY\n   - Duration: 15-20 minutes\n   - Put on headphones and get into a relaxed position.\n   - Listen to the specifically recommended therapeutic tracks."
        
    return {
        "session_id": session_id_str,
        "patient_id": patient.patient_id,
        "patient_name": patient.name,
        "anxiety_level": anxiety_level,
        "vital_signs": {
            "heart_rate": latest_data.heart_rate,
            "heart_rate_status": vital_statuses.get('heart_rate_status', "Normal"),
            "blood_pressure": f"{latest_data.systolic_bp}/{latest_data.diastolic_bp}",
            "blood_pressure_status": vital_statuses.get('blood_pressure_status', "Normal"),
            "gsr_value": latest_data.gsr_value,
            "gsr_status": vital_statuses.get('gsr_status', "Normal"),
            "body_temperature": latest_data.body_temperature
        },
        "recommended_tracks": tracks,
        "specialists": specialists,
        "foot_massage_recommended": foot_recommended,
        "therapy_plan": therapy_plan
    }

@router.get("/sessions/{session_id}")
def get_session(session_id: str, db: Session = Depends(get_db)):
    session = db.query(TherapySession).filter(TherapySession.session_id == session_id).first()
    if not session:
         raise HTTPException(status_code=404, detail="Session not found")
    return {"session_id": session.session_id, "anxiety_level": session.initial_anxiety.value if hasattr(session.initial_anxiety, 'value') else str(session.initial_anxiety)}

@router.get("/sessions/patient/{patient_id}")
def get_patient_sessions(patient_id: str, db: Session = Depends(get_db)):
    patient = db.query(Patient).filter(Patient.patient_id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    sessions = db.query(TherapySession).filter(TherapySession.patient_id == patient.id).order_by(TherapySession.start_time.desc()).all()
    
    return [
        {
            "session_id": s.session_id,
            "start_time": s.start_time,
            "initial_anxiety": s.initial_anxiety.value if hasattr(s.initial_anxiety, 'value') else str(s.initial_anxiety),
            "duration": s.session_duration,
            "rating": s.rating,
            "final_anxiety": s.final_anxiety.value if s.final_anxiety else None,
            "foot_massage_completed": s.foot_massage_completed
        } for s in sessions
    ]

class SessionEnd(BaseModel):
    session_id: str
    duration_minutes: int = Field(ge=0, le=1440)
    foot_massage_completed: bool
    rating: Optional[int] = Field(default=None, ge=1, le=5)
    final_anxiety: Optional[Literal['LOW', 'MEDIUM', 'HIGH']] = None
    patient_feedback: Optional[str] = Field(default=None, max_length=2000)

@router.post("/end")
def end_therapy_session(data: SessionEnd, db: Session = Depends(get_db)):
    session = db.query(TherapySession).filter(TherapySession.session_id == data.session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    session.session_duration = data.duration_minutes
    session.foot_massage_completed = data.foot_massage_completed
    session.end_time = func.now()
    if data.rating is not None:
        session.rating = data.rating
    if data.final_anxiety:
        session.final_anxiety = AnxietyLevel(data.final_anxiety)
    if data.patient_feedback:
        session.patient_feedback = data.patient_feedback.strip()
    db.commit()
    db.refresh(session)
    return {"status": "success", "duration": session.session_duration, "end_time": session.end_time, "rating": session.rating, "final_anxiety": session.final_anxiety.value if session.final_anxiety else None}
