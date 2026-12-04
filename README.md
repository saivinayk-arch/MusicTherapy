# 🎵 Personalized Music Intervention for Chronic Disease Management

A mobile and web health app that reads a patient's vital signs, estimates their anxiety level with a rule-based scoring engine, and then plays calming music matched to their condition.

> ⚠️ **Disclaimer:** This is an academic project. It is not a medical device and does not give medical advice. Always consult a qualified doctor.

## 🎓 Project Info
| | |
|---|---|
| **Team** | Saivinay1, Saivinay2, Saivinay3 |

---

## ✨ Features
- **Vital-sign capture:** heart rate, blood pressure, SpO₂, body temperature (°F) and GSR (skin response), with range validation and typical-value hints.
- **Anxiety detection:** a transparent multi-parameter scoring engine gives **LOW / MEDIUM / HIGH**.
- **Personalised music:** tracks are chosen from the anxiety level and the patient's medical history (BP, insomnia, anxiety, diabetes and so on). The app plays 30-second previews.
- **Specialist directory:** a Mumbai directory of music therapists and psychiatrists, with tap-to-call. It also appears automatically on HIGH anxiety.
- **Session feedback:** the user records how they feel afterwards plus a 1–5 star rating, which gives a **before/after** comparison.
- **History and weekly report:** past sessions with anxiety badges, and a 7-day summary of sessions, time listened and how often music helped.
- **Breathing guide:** an animated 4-second in / 4-second out guide on Home and during sessions.
- **Real ECG sensor support:** an AD8232 + Arduino streams a live ECG; the app shows the waveform and heart rate and fills in your vitals (see [arduino/README.md](./arduino/README.md)). A built-in demo mode works without hardware.
- **Light and dark mode**, persistent login and a Music Library tab.
- Runs on **iOS, Android and web** from one codebase.

## 🏗️ Architecture

```
 ┌────────────────────────┐   HTTP/JSON    ┌───────────────────────┐      ┌───────────────┐
 │ Mobile / Web app       │ ─────────────► │ FastAPI backend       │ ───► │ MySQL 8       │
 │ React Native + Expo 54 │ ◄───────────── │ SQLAlchemy · Pydantic │ ◄─── │ 8 tables      │
 └────────────────────────┘                 └──────────┬────────────┘      └───────────────┘
        ▲  30s previews                                │
        └──────────────────────────────  Spotify API ──┴── iTunes Search API (automatic fallback)
```

| Layer | Technology |
|---|---|
| Frontend | React Native 0.81, Expo SDK 54, React Navigation, expo-audio |
| Backend | Python 3.9+, FastAPI, SQLAlchemy 2, Pydantic 2, Uvicorn |
| Database | MySQL 8 |
| Music | Spotify Web API (Spotipy), with the free iTunes Search API as fallback |
| DevOps | Docker + Docker Compose, Postman collection |

## 📁 Project Structure
```
MusicTherapy/
├── backend/python-backend/   FastAPI app (routes, models, services), Dockerfile, requirements
├── mobile/MusicTherapyApp/   Expo app (screens, components, services)
├── database/                 schema.sql + sample_data.sql
├── postman/                  Postman collection + environment
├── arduino/                  AD8232 ECG sensor: Arduino sketch + serial→WebSocket bridge (ecg_bridge.py)
├── docker-compose.yml        MySQL + API in one command
├── README.md                 ← you are here
├── USER_GUIDE.md             how to use the app
├── SETUP_GUIDE.md            install and run (Docker or manual), troubleshooting
├── API_DOCUMENTATION.md      every endpoint
└── TESTING_GUIDE.md          demo script and test checklist
```

## 🚀 Quick Start

### Option A: Docker (easiest, database and API)
```bash
docker compose up --build
```
- API docs: <http://localhost:8080/docs>. The database is created and seeded with 4 sample patients automatically.
- Then start the app (it runs on your machine, not in Docker):
```bash
cd mobile/MusicTherapyApp
npm install
npx expo start        # press w for web, or scan the QR code with Expo Go
```

### Option B: Manual
See **[SETUP_GUIDE.md](./SETUP_GUIDE.md)** for the full step-by-step (MySQL, backend venv, Expo).

> No IP configuration is needed. The app finds the API on the same machine that runs `expo start`.

## 🧠 How the anxiety engine works
Each reading adds points, and the total decides the level (**≥ 7 HIGH, ≥ 3 MEDIUM, otherwise LOW**):

| Signal | Points |
|---|---|
| Heart rate | >100 → 4 · >85 → 3 · >75 → 1 · <55 → 2 |
| Blood pressure | >150/95 → 4 · >135/88 → 3 · >125/82 → 2 |
| GSR (µS) | >8 → 4 · >6 → 3 · >4 → 2 · >2 → 1 |
| Body temp (°F) | >101 → 3 · >99.5 → 1 |
| HRV (estimated) | <25 → 3 · <45 → 2 · <60 → 1 |

This is a **rule-based** engine, not a machine-learning model. It is simple, explainable and easy to audit. See `backend/python-backend/app/services/anxiety_detection.py`.

## 📚 Documentation
- 📖 [User Guide](./USER_GUIDE.md): how to use the app
- 🛠️ [Setup Guide](./SETUP_GUIDE.md): install, run, troubleshoot
- 🔌 [API Documentation](./API_DOCUMENTATION.md) and the [Postman collection](./postman/)
- ✅ [Testing Guide](./TESTING_GUIDE.md)

## ⚠️ Known Limitations
- **Login is email-only** (no password or token). It is fine for a demo, but add real authentication before real patients use it.
- **Only heart rate can come from a sensor** (AD8232 ECG). Blood pressure, SpO₂, temperature and GSR are still typed in. The Arduino sketch has not been tested on a physical board yet.
- **HRV is an estimate**, not a measurement.
- **Spotify** needs the app owner to have Premium (otherwise the API returns 403). The app falls back to iTunes automatically.
- Music is not a substitute for medical treatment.

## 🔭 Future Work
More sensors (GSR, temperature, SpO₂), a machine-learning anxiety classifier, JWT authentication, cloud deployment, push-notification reminders, and doctor-facing dashboards.
