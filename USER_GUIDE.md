# 📖 User Guide: how to use the app

This guide walks through the app screen by screen. To install and start it, see [SETUP_GUIDE.md](./SETUP_GUIDE.md).

## 1. Sign in or create an account
- **Sign In:** enter the email you registered with. There is no password yet.
- **Quick access:** the buttons **Saivinay1, Saivinay2, Saivinay3** sign into demo accounts (they are created automatically the first time).
- **New patient?** Tap **"New patient? Create an account"** and fill in:
  - email, full name, gender, phone, height (cm), weight (kg)
  - **date of birth** as `YYYY-MM-DD`. Your age is calculated for you, and a date in the future is rejected.
- You stay signed in when you close the app. Use **Profile → Logout** to sign out.

## 2. Home
- A greeting, plus a **breathing guide** (the circle grows as you breathe in and shrinks as you breathe out).
- **Begin Therapy** starts a session. It needs a vitals reading first. If there isn't one, the app offers to take you to **Log vitals**.
- **Wellness Hub** cards: **Log vitals · History · Specialists · Reports**.
- Pull down to refresh.

## 3. Log your vitals
Open **Home → Log vitals** and fill in all six readings:

| Field | Typical range | Allowed |
|---|---|---|
| Heart rate (BPM) | 60–100 | 20–250 |
| SpO₂ (%) | 95–100 | 50–100 |
| Systolic BP (mmHg) | 90–120 | 50–260 |
| Diastolic BP (mmHg) | 60–80 | 30–160 (must be lower than systolic) |
| Body temp (**°F**) | 97–99 | 90–110 |
| GSR (µS) | higher = more stress | 0–100 |

**Have an ECG sensor?** Tap **Measure heart rate with ECG sensor**, wait for a steady BPM, then **Use this heart rate** to fill the field (setup: `arduino/README.md`; a demo signal is available without hardware).

Switch **"Current foot related issue"** on if your feet are bothering you right now. Tap **Save Vital Signs**.

## 4. Start a therapy session
1. Tap **Begin Therapy** on Home.
2. The session screen shows your **anxiety level** (Low / Medium / High) and your vitals, with a running timer and breathing guide.
3. Tap a track to **play or pause** a 30-second preview (only one plays at a time). Tracks without a preview open in a music app instead.
4. On **High** anxiety, a list of **specialists in Mumbai** appears.
5. When you're done, tap **Finish Session**.

## 5. Rate your session (before / after)
A sheet asks:
- **How do you feel now?** Calm / A bit tense / Still anxious
- **Rate this session**, 1–5 stars
- An optional note

Tap **Save session** (or **Skip**). Your answers are used in History and Reports.

## 6. Music Library
Search any term or pick a category (Calm, Deep Sleep, Stress Relief, Nature, Instrumental). Tap a card to play its preview.

## 7. History
Every session with its date, an anxiety badge, listening time, how you felt afterwards, and your star rating. A session you never finished shows **Incomplete**.

## 8. Reports (weekly)
Last-7-days summary: number of sessions, total minutes, your **average anxiety** (scale 1–3) and **"Did music help?"**, for example *"You felt calmer after 3 of 4 rated sessions."*

## 9. Specialists
**Home → Specialists** lists music therapists and psychiatrists in Mumbai. Tap **Call** to dial.

## 10. Profile & Settings
- **Profile:** your details, medical history and foot issues.
- **Settings** (gear icon): dark mode, and reminder and biometric switches (these two are not saved yet), plus app info.

## ❓ FAQ
**"Vitals needed first"?** Save a reading under *Log vitals* before starting a session.
**Nothing loads / "Can't reach the server"?** The backend isn't running, or your phone is on a different Wi-Fi. See [SETUP_GUIDE.md](./SETUP_GUIDE.md#troubleshooting).
**Why is my anxiety "High" for normal-looking values?** Several moderately elevated readings add up. See the scoring table in the [README](./README.md#-how-the-anxiety-engine-works).
**No music?** The app needs internet. If Spotify is unavailable it uses iTunes previews automatically.

> ⚠️ This app supports relaxation. It does not diagnose or treat any condition. If you feel unwell, contact a doctor or emergency services.
