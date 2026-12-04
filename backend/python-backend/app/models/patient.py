from sqlalchemy import Column, BigInteger, Integer, String, Float, Boolean, Text, DateTime, Date, ForeignKey, Enum as SQLEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.utils.database import Base
import enum

class AnxietyLevel(enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"

class Patient(Base):
    __tablename__ = "patients"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    patient_id = Column(String(50), unique=True, index=True, nullable=False)
    name = Column(String(255), nullable=False)
    age = Column(Integer)
    date_of_birth = Column(Date)
    gender = Column(String(20))
    height = Column(Float)
    weight = Column(Float)
    email = Column(String(255), unique=True, index=True)
    phone = Column(String(20))
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

    # Relationships
    physiological_data = relationship("PhysiologicalData", back_populates="patient", cascade="all, delete-orphan")
    therapy_sessions = relationship("TherapySession", back_populates="patient", cascade="all, delete-orphan")
    medical_conditions = relationship("MedicalCondition", back_populates="patient", cascade="all, delete-orphan")
    foot_issues = relationship("FootIssue", back_populates="patient", cascade="all, delete-orphan")


class MedicalCondition(Base):
    __tablename__ = "medical_conditions"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    patient_id = Column(BigInteger, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False)
    condition_name = Column(String(100), nullable=False)
    severity = Column(String(50))

    patient = relationship("Patient", back_populates="medical_conditions")


class FootIssue(Base):
    __tablename__ = "foot_issues"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    patient_id = Column(BigInteger, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False)
    issue = Column(String(255), nullable=False)

    patient = relationship("Patient", back_populates="foot_issues")


class PhysiologicalData(Base):
    __tablename__ = "physiological_data"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    patient_id = Column(BigInteger, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False)
    heart_rate = Column(Integer)
    systolic_bp = Column(Integer)
    diastolic_bp = Column(Integer)
    gsr_value = Column(Float)
    body_temperature = Column(Float)
    heart_rate_variability = Column(Float)
    spo2 = Column(Integer)
    foot_issue_flag = Column(Boolean, default=False)
    timestamp = Column(DateTime, default=func.now(), index=True)

    patient = relationship("Patient", back_populates="physiological_data")


class TherapySession(Base):
    __tablename__ = "therapy_sessions"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    session_id = Column(String(50), unique=True, index=True, nullable=False)
    patient_id = Column(BigInteger, ForeignKey("patients.id", ondelete="CASCADE"), nullable=False)
    initial_anxiety = Column(SQLEnum(AnxietyLevel), nullable=False)
    final_anxiety = Column(SQLEnum(AnxietyLevel), nullable=True)
    foot_massage_recommended = Column(Boolean, default=False)
    foot_massage_completed = Column(Boolean, default=False)
    session_duration = Column(Integer, nullable=True)
    patient_feedback = Column(Text, nullable=True)
    rating = Column(Integer, nullable=True)
    start_time = Column(DateTime, default=func.now())
    end_time = Column(DateTime, nullable=True)

    patient = relationship("Patient", back_populates="therapy_sessions")


class MusicTrack(Base):
    __tablename__ = "music_tracks"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    spotify_track_id = Column(String(100), unique=True, index=True, nullable=False)
    title = Column(String(255), nullable=False)
    artist = Column(String(255))
    album = Column(String(255))
    genre = Column(String(100))
    tempo = Column(Integer)
    mood = Column(String(50))
    duration = Column(Integer)
    spotify_uri = Column(String(255))
    preview_url = Column(String(500))
    album_art_url = Column(String(500))
    average_rating = Column(Float, default=0.0)
    play_count = Column(Integer, default=0)
    added_at = Column(DateTime, default=func.now())

    tags = relationship("TherapeuticTag", back_populates="track", cascade="all, delete-orphan")


class TherapeuticTag(Base):
    __tablename__ = "therapeutic_tags"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    track_id = Column(BigInteger, ForeignKey("music_tracks.id", ondelete="CASCADE"), nullable=False)
    tag = Column(String(50), nullable=False)

    track = relationship("MusicTrack", back_populates="tags")


class SessionTrack(Base):
    __tablename__ = "session_tracks"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    session_id = Column(BigInteger, ForeignKey("therapy_sessions.id", ondelete="CASCADE"), nullable=False)
    spotify_track_id = Column(String(100), nullable=False)
    play_order = Column(Integer)
    played_at = Column(DateTime, default=func.now())
