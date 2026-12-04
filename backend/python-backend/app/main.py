from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import patient_routes, therapy_routes, music_routes

app = FastAPI(
    title="Music Therapy System API",
    description="Backend API for Personalized Music Intervention for Chronic Disease Management",
    version="1.0.0"
)

# CORS configuration for connecting with the mobile app
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For development purposes
    allow_credentials=False,  # no cookies/sessions are used
    allow_methods=["*"],
    allow_headers=["*"],
)

# Including routers for different domains
app.include_router(patient_routes.router, prefix="/api/patients", tags=["Patients"])
app.include_router(therapy_routes.router, prefix="/api/therapy", tags=["Therapy"])
app.include_router(music_routes.router, prefix="/api/music", tags=["Music"])

@app.get("/", tags=["System"])
def read_root():
    return {"message": "Welcome to the Music Therapy System API", "docs": "/docs"}

@app.get("/health", tags=["System"])
def health_check():
    return {"status": "ok", "service": "Music Therapy Backend is up and running"}
