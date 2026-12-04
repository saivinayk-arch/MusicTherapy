# API Documentation

REST API built with FastAPI. Base URL: `http://localhost:8080` (use your Mac's IP from a phone).
Interactive Swagger docs: `http://localhost:8080/docs` · Ready-made requests: `postman/MusicTherapy.postman_collection.json`.

**Conventions**
- All bodies are JSON. Errors return `{ "detail": "<message>" }` (422 validation errors return a list under `detail`).
- Patient IDs look like `P001`; session IDs like `SES12345678`.
- Temperature is in **°F** (Celsius values 30-45 are tolerated and converted by the anxiety engine).
- Emails are trimmed and compared case-insensitively.
- There is no password/token authentication yet: login is by email only (demo-level security).

| Status | Meaning |
|---|---|
| 200 / 201 | Success |
| 400 | Business rule failed (duplicate email, invalid/future date of birth, no vitals recorded yet) |
| 404 | Patient or session not found |
| 422 | Request body/query failed validation (out-of-range value, missing field) |

---

## 1. System
| Method | Path | Description |
|---|---|---|
| GET | `/` | Welcome message and link to docs |
| GET | `/health` | `{ "status": "ok", ... }` |

## 2. Patients (`/api/patients`)

| Method | Path | Description |
|---|---|---|
| GET | `/api/patients` | List all patients (`patient_id`, `name`, `age`, `gender`) |
| GET | `/api/patients/{patient_id}` | Full profile incl. `medical_history` (object) and `foot_related_issues` (list) |
| POST | `/api/patients/register` | Create a patient (201) |
| POST | `/api/patients/login` | Look up a patient by email |
| PUT | `/api/patients/{patient_id}` | Update profile fields (all optional) |
| GET | `/api/patients/specialists` | Mumbai specialist directory |
| POST | `/api/patients/physiological-data` | Save a set of vitals |

**Register** body:
```json
{
  "name": "Rajesh Kumar", "age": 55, "date_of_birth": "1971-05-15", "gender": "Male",
  "height": 170, "weight": 75, "email": "rajesh@example.com", "phone": "+91-9820012345",
  "medical_history": { "BP": "Stage 2" }, "foot_related_issues": ["Poor circulation"]
}
```
Returns `{ "id": 1, "patient_id": "P123456", "name": "..." }`. `date_of_birth` must be `YYYY-MM-DD` and not in the future; `medical_history` and `foot_related_issues` are optional.

**Login** body: `{ "email": "rajesh@example.com" }` → `{ "patient_id": "P001", "name": "..." }` (404 if unknown).

**Update** body (any subset): `name, age, date_of_birth, gender, height, weight, phone`.

**Save vitals** body:
```json
{ "patient_id": "P001", "heart_rate": 92, "systolic_bp": 135, "diastolic_bp": 88,
  "gsr_value": 5.5, "body_temperature": 98.6, "spo2": 97, "foot_issue_flag": false }
```
| Field | Allowed range |
|---|---|
| heart_rate | 20 – 250 BPM |
| systolic_bp / diastolic_bp | 50 – 260 / 30 – 160 mmHg |
| gsr_value | 0 – 100 µS |
| body_temperature | 30 – 115 (°F; °C also accepted) |
| spo2 | 50 – 100 % |

Returns `{ "id", "heart_rate_variability", "timestamp" }`. HRV is an estimate (no HRV sensor).

## 3. Therapy (`/api/therapy`)

| Method | Path | Description |
|---|---|---|
| POST | `/api/therapy/start?patient_id=P001` | Start a session from the patient's **latest vitals** |
| GET | `/api/therapy/sessions/{session_id}` | Session id and initial anxiety level |
| GET | `/api/therapy/sessions/patient/{patient_id}` | History, newest first |
| POST | `/api/therapy/end` | Finish a session and record feedback |

**Start** returns 400 if the patient has no vitals. Response:
```json
{ "session_id": "SES12345678", "patient_id": "P001", "patient_name": "...",
  "anxiety_level": "LOW | MEDIUM | HIGH",
  "vital_signs": { "heart_rate": 92, "heart_rate_status": "Elevated", "blood_pressure": "135/88",
                   "blood_pressure_status": "Elevated", "gsr_value": 5.5, "gsr_status": "Moderate Stress",
                   "body_temperature": 98.6 },
  "recommended_tracks": [ { "spotify_track_id", "title", "artist", "album", "duration", "preview_url", "album_art_url", "spotify_uri", "tempo", "mood" } ],
  "specialists": [ ... only when HIGH ... ],
  "foot_massage_recommended": true, "therapy_plan": "..." }
```
Anxiety is a rule-based score (heart rate, BP, GSR, temperature, HRV): ≥ 7 = HIGH, ≥ 3 = MEDIUM, else LOW.

**End** body:
```json
{ "session_id": "SES12345678", "duration_minutes": 15, "foot_massage_completed": true,
  "rating": 5, "final_anxiety": "LOW", "patient_feedback": "Felt calmer" }
```
`rating` (1-5), `final_anxiety` (`LOW|MEDIUM|HIGH`) and `patient_feedback` (≤ 2000 chars) are optional; `duration_minutes` is 0-1440.
Returns `{ "status", "duration", "end_time", "rating", "final_anxiety" }`.

**History item:** `session_id, start_time, initial_anxiety, final_anxiety, duration, rating, foot_massage_completed`.

## 4. Music (`/api/music`)
| Method | Path | Description |
|---|---|---|
| GET | `/api/music/search?query=calm&limit=10` | Search tracks. `query` required, `limit` 1-50 (default 10) |

Tries **Spotify** first. If Spotify is unavailable (e.g. HTTP 403 because the app owner has no Premium), it falls back to the free **iTunes Search API**, which returns 30-second `preview_url`s and artwork. Track ids from the fallback are prefixed `itunes_`. The shape is identical either way.
