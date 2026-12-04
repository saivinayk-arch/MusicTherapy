# ✅ Testing Guide

Use this as a checklist and as a demo script. Start the database, backend and app first ([SETUP_GUIDE.md](./SETUP_GUIDE.md)).

## Part 1: API checks (Swagger or Postman)
Open <http://localhost:8080/docs>, or import `postman/MusicTherapy.postman_collection.json` + `postman/MusicTherapy.local.postman_environment.json` and run the folders **top to bottom** (IDs are passed on automatically).

| # | Request | Expected |
|---|---|---|
| 1 | `GET /health` | `200`, `status: ok` |
| 2 | `GET /api/patients` | 4 sample patients (more if you registered) |
| 3 | `GET /api/music/search?query=calm` | tracks with `preview_url` (Spotify or iTunes) |
| 4 | `POST /api/patients/register` twice with the same email | `201`, then `400` |
| 5 | Register with `"date_of_birth": "01-05-1996"` | `400` |
| 6 | `POST /api/patients/physiological-data` with `heart_rate: 400` | `422` |
| 7 | `POST /api/therapy/start?patient_id=<new patient>` before any vitals | `400` |

## Part 2: Anxiety engine
Save these vitals for a patient, then `POST /api/therapy/start`:

| Case | Vitals | Expected |
|---|---|---|
| High | HR 115, BP 155/98, GSR 11.2, temp 100.2 °F | `HIGH`, specialists returned, `foot_massage_recommended: true` |
| Medium | HR 92, BP 135/88, GSR 5.5, temp 98.6 | `MEDIUM` |
| Low | HR 72, BP 118/78, GSR 1.5, temp 98.4 | `LOW` |

Also confirm the saved `gsr_value` appears in the database.

## Part 3: Session feedback
`POST /api/therapy/end` with `rating: 5`, `final_anxiety: "LOW"` → `200`; `rating: 9` → `422`. `GET /api/therapy/sessions/patient/{id}` shows both values.

## Part 4: App walkthrough (demo script)
1. **Sign in** with the **Saivinay1** quick-access button → Home shows "Good …, Saivinay1".
2. Tap **Begin Therapy** with no vitals → prompt "Vitals needed first" → **Log vitals**.
3. Enter HR 105, SpO₂ 96, BP 152/96, temp 99.8, GSR 8.4 → **Save**.
4. **Begin Therapy** → shows **High** anxiety, tracks, specialists.
5. Tap a track → it plays; tap again → it pauses.
6. **Finish Session** → choose "Calm", 5 stars → **Save session**.
7. **History** → the new session shows a High badge, "Felt afterwards: Low" and ★★★★★.
8. **Reports** → "You felt calmer after 1 of 1 rated session".
9. **Music Library** → pick **Deep Sleep** → tracks load, one plays.
10. **Profile → ⚙ Settings** → toggle dark mode. Reload the page → you are still signed in.

## Part 5: Edge cases
- Stop the backend → Home shows "Can't reach the server" with **Try again**.
- Register with a future date of birth → clear error message.
- Vitals with diastolic ≥ systolic → rejected with a message.

## Automated checks (optional)
Backend tests can run against SQLite (no MySQL needed). Ask a maintainer for `smoke_test.py`, or use the Postman collection as the regression suite.
