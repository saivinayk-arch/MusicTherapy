# Music Therapy Backend (FastAPI)

REST API for the Music Therapy system: patients, vitals, anxiety scoring, music recommendations and sessions.

## Stack
FastAPI · SQLAlchemy 2 · Pydantic 2 · MySQL 8 · Spotipy (Spotify) with an iTunes fallback.

## Run
```bash
python3 -m venv venv && source venv/bin/activate     # Python 3.9–3.12
pip install -r requirements.txt
cp .env.example .env                                  # edit DB password / Spotify keys (never commit .env)
uvicorn app.main:app --reload --host 0.0.0.0 --port 8080
```
Docs: <http://localhost:8080/docs>. Or use Docker from the repo root: `docker compose up --build`.

## Layout
```
app/
  main.py                   app, CORS, routers
  routes/                   patient_routes.py · therapy_routes.py · music_routes.py
  services/
    anxiety_detection.py    rule-based LOW/MEDIUM/HIGH scoring
    music_recommendation.py query building + specialists
    spotify_service.py      Spotify search with iTunes fallback
  models/patient.py         SQLAlchemy tables
  utils/database.py         engine + session dependency
config.py                   settings from .env
```

## Notes
- Body temperature is **°F** (Celsius is auto-converted).
- Inputs are validated (e.g. heart rate 20–250); invalid data returns 422.
- Login is email-only (demo). See [API_DOCUMENTATION.md](../../API_DOCUMENTATION.md) for every endpoint.
