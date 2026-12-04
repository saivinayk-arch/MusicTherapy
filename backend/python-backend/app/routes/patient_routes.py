import random
from datetime import date
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.patient import Patient, MedicalCondition, FootIssue, PhysiologicalData
from app.services.music_recommendation import get_specialist_recommendations
from app.utils.database import get_db

router = APIRouter()


class PatientCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    age: int = Field(ge=0, le=130)
    date_of_birth: str
    gender: str
    height: Optional[float] = None
    weight: Optional[float] = None
    email: str = Field(min_length=3, max_length=255)
    phone: str = Field(max_length=20)
    medical_history: Dict[str, str] = {}
    foot_related_issues: List[str] = []


class PhysioDataInput(BaseModel):
    patient_id: str
    heart_rate: int = Field(ge=20, le=250)
    systolic_bp: int = Field(ge=50, le=260)
    diastolic_bp: int = Field(ge=30, le=160)
    gsr_value: float = Field(ge=0, le=100)
    # The mobile app sends Fahrenheit; Celsius readings (30-45) are also tolerated.
    body_temperature: float = Field(ge=30, le=115)
    spo2: int = Field(ge=50, le=100)
    foot_issue_flag: bool = False


class PatientLogin(BaseModel):
    email: str


class PatientUpdate(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = Field(default=None, ge=0, le=130)
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None
    height: Optional[float] = None
    weight: Optional[float] = None
    phone: Optional[str] = Field(default=None, max_length=20)


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def _find_by_email(db: Session, email: str) -> Optional[Patient]:
    return db.query(Patient).filter(func.lower(Patient.email) == _normalize_email(email)).first()


def _parse_dob(value: str) -> date:
    try:
        parsed = date.fromisoformat(value)
    except ValueError:
        raise HTTPException(status_code=400, detail="Date of birth must be in YYYY-MM-DD format.")
    if parsed > date.today():
        raise HTTPException(status_code=400, detail="Date of birth cannot be in the future.")
    return parsed


def _new_patient_id(db: Session) -> str:
    for _ in range(10):
        candidate = f"P{random.randint(100000, 999999)}"
        if not db.query(Patient.id).filter(Patient.patient_id == candidate).first():
            return candidate
    raise HTTPException(status_code=500, detail="Could not allocate a patient ID. Please try again.")


@router.get("/specialists")
def fetch_specialists():
    return get_specialist_recommendations()


@router.post("/register", status_code=201)
def register_patient(patient: PatientCreate, db: Session = Depends(get_db)):
    email = _normalize_email(patient.email)
    if _find_by_email(db, email):
        raise HTTPException(status_code=400, detail="Email already registered. Please login instead.")

    dob = _parse_dob(patient.date_of_birth)

    new_patient = Patient(
        patient_id=_new_patient_id(db),
        name=patient.name.strip(),
        age=patient.age,
        date_of_birth=dob,
        gender=patient.gender,
        height=patient.height,
        weight=patient.weight,
        email=email,
        phone=patient.phone,
    )
    db.add(new_patient)
    db.flush()  # assigns new_patient.id without committing yet

    for condition, severity in patient.medical_history.items():
        db.add(MedicalCondition(patient_id=new_patient.id, condition_name=condition, severity=severity))
    for issue in patient.foot_related_issues:
        db.add(FootIssue(patient_id=new_patient.id, issue=issue))

    # Single commit: the patient and their conditions are saved together or not at all.
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail="Email already registered. Please login instead.")
    db.refresh(new_patient)
    return {"id": new_patient.id, "patient_id": new_patient.patient_id, "name": new_patient.name}


@router.post("/login")
def login_patient(data: PatientLogin, db: Session = Depends(get_db)):
    patient = _find_by_email(db, data.email)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return {"patient_id": patient.patient_id, "name": patient.name}


@router.post("/physiological-data")
def save_physiological_data(data: PhysioDataInput, db: Session = Depends(get_db)):
    patient = db.query(Patient).filter(Patient.patient_id == data.patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    # Mock Heart Rate Variability estimate (no HRV sensor attached)
    hrv = max(0.0, 100 - (data.heart_rate * 0.5))

    physio_data = PhysiologicalData(
        patient_id=patient.id,
        heart_rate=data.heart_rate,
        systolic_bp=data.systolic_bp,
        diastolic_bp=data.diastolic_bp,
        gsr_value=data.gsr_value,
        body_temperature=data.body_temperature,
        heart_rate_variability=hrv,
        spo2=data.spo2,
        foot_issue_flag=data.foot_issue_flag,
    )
    db.add(physio_data)
    db.commit()
    db.refresh(physio_data)

    return {"id": physio_data.id, "heart_rate_variability": hrv, "timestamp": physio_data.timestamp}


@router.get("")
def get_all_patients(db: Session = Depends(get_db)):
    patients = db.query(Patient).all()
    return [{"patient_id": p.patient_id, "name": p.name, "age": p.age, "gender": p.gender} for p in patients]


@router.get("/{patient_id}")
def get_patient(patient_id: str, db: Session = Depends(get_db)):
    patient = db.query(Patient).filter(Patient.patient_id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    med_history = {mc.condition_name: mc.severity for mc in patient.medical_conditions}
    foot_issues = [fi.issue for fi in patient.foot_issues]

    return {
        "patient_id": patient.patient_id,
        "name": patient.name,
        "age": patient.age,
        "date_of_birth": patient.date_of_birth,
        "gender": patient.gender,
        "height": patient.height,
        "weight": patient.weight,
        "email": patient.email,
        "phone": patient.phone,
        "medical_history": med_history,
        "foot_related_issues": foot_issues,
    }


@router.put("/{patient_id}")
def update_patient(patient_id: str, data: PatientUpdate, db: Session = Depends(get_db)):
    patient = db.query(Patient).filter(Patient.patient_id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    if data.name:
        patient.name = data.name.strip()
    if data.age is not None:
        patient.age = data.age
    if data.date_of_birth:
        patient.date_of_birth = _parse_dob(data.date_of_birth)
    if data.gender:
        patient.gender = data.gender
    if data.height is not None:
        patient.height = data.height
    if data.weight is not None:
        patient.weight = data.weight
    if data.phone:
        patient.phone = data.phone

    db.commit()
    db.refresh(patient)
    return {"message": "Patient updated successfully", "name": patient.name}
