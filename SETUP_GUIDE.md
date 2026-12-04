# 🛠️ Setup Guide

Two ways to run the backend and database: **Docker** (fastest) or **manual**. The mobile/web app is always started with Expo.

## Prerequisites
| Tool | Needed for | Check |
|---|---|---|
| Node.js 18+ | the app | `node -v` |
| Docker Desktop | Option A | `docker --version` |
| Python 3.9–3.12 *(not 3.13+)* and MySQL 8 | Option B | `python3 --version`, `mysql --version` |
| Expo Go app (optional) | running on a phone | App Store / Google Play |

## Option A: Docker (database + API)
```bash
docker compose up --build
```
- Starts MySQL 8 and the API. On first start the schema and the sample data are loaded automatically.
- API docs: <http://localhost:8080/docs> · Health: <http://localhost:8080/health>
- Port clash? Use `API_PORT=8090 DB_PORT=3308 docker compose up --build`.
- Optional Spotify keys: put `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` in a `.env` file **next to `docker-compose.yml`** (it is git-ignored). Without them, music uses iTunes.
- Stop: `docker compose down` · Reset the database too: `docker compose down -v`.

## Option B: Manual

### 1. Database
```bash
brew services start mysql
mysql -u root < database/schema.sql
mysql -u root < database/sample_data.sql   # run once; it uses fixed ids 1–4
```
(If root has a password, add `-p`.) Check with `mysql -u root -e "SELECT patient_id,name FROM music_therapy_db.patients"`.

### 2. Backend
```bash
cd backend/python-backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # then edit .env (DB password, Spotify keys)
uvicorn app.main:app --reload --host 0.0.0.0 --port 8080
```
Open <http://localhost:8080/docs>. **Keep `--host 0.0.0.0`**, because phones need it.

### `.env` settings
| Key | Default | Notes |
|---|---|---|
| `MYSQL_USER` / `MYSQL_PASSWORD` | `root` / empty | special characters in the password are fine |
| `MYSQL_HOST` / `MYSQL_PORT` / `MYSQL_DATABASE` | `localhost` / `3306` / `music_therapy_db` | |
| `SPOTIFY_CLIENT_ID` / `SPOTIFY_CLIENT_SECRET` | empty | optional; get them at developer.spotify.com. Needs a **Premium** owner, otherwise iTunes is used |
| `DEBUG` | `True` | prints SQL; set `False` for quiet logs |

> 🔒 **Never commit `.env`.** It is already in `.gitignore`.

## 3. The app (mobile + web)
```bash
cd mobile/MusicTherapyApp
npm install
npx expo start
```
| To run on | Do this |
|---|---|
| **Web** | press `w`, or open <http://localhost:8081> |
| **Phone** | install **Expo Go**, join the **same Wi-Fi** as your computer, scan the QR code |
| **iOS Simulator** | press `i` (needs Xcode, and `sudo xcode-select -s /Applications/Xcode.app`) |
| **Android emulator** | press `a` (needs Android Studio) |

The app finds the API automatically, so no IP editing is needed. To override: `EXPO_PUBLIC_API_URL=http://<ip>:8080/api npx expo start`.

## 4. Optional: ECG sensor
See **[arduino/README.md](./arduino/README.md)** for wiring and flashing. To try it without hardware:
```bash
cd arduino && python3 -m venv venv && source venv/bin/activate && pip install -r requirements.txt
python ecg_bridge.py --simulate
```
Then in the app: **Home → Log vitals → Measure heart rate with ECG sensor**.

## Order to start things
1. Database (Docker or MySQL) → 2. Backend → 3. Expo app → 4. (optional) ECG bridge.

## Troubleshooting
| Problem | Fix |
|---|---|
| App says **"Cannot reach the server"** | Backend not running, not started with `--host 0.0.0.0`, or phone on a different Wi-Fi. Test `http://<your-ip>:8080/health` in the phone's browser. |
| `Address already in use` (8080/8081) | `lsof -ti :8080 \| xargs kill` (or `:8081`), or pick another port. |
| `Can't connect to MySQL` | Start MySQL (`brew services start mysql`) and check `.env`. In Docker, wait for the `db` health check. |
| `Unknown database music_therapy_db` | Run `schema.sql` (Option B step 1). |
| Duplicate entry when loading sample data | It was loaded already. Skip it. |
| No music / empty library | Needs internet. Spotify 403 → iTunes fallback is automatic. |
| `pip install` fails on Python 3.13+ | Use Python 3.9–3.12. |
| Expo package version warnings | `npx expo install --fix` |
| iOS Simulator won't open | `sudo xcode-select -s /Applications/Xcode.app` |

See also: [README](./README.md) · [User Guide](./USER_GUIDE.md) · [API docs](./API_DOCUMENTATION.md) · [Testing](./TESTING_GUIDE.md)
