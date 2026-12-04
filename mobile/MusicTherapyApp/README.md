# Music Therapy App (React Native + Expo)

Runs on **iOS, Android and web** from one codebase.

## Run
```bash
npm install
npx expo start      # w = web · scan QR with Expo Go · i = iOS simulator · a = Android emulator
```
The backend must be running (see the repo root). The app finds the API automatically on the machine running `expo start`; override with `EXPO_PUBLIC_API_URL=http://<ip>:8080/api`.

## Structure
```
App.js / index.js        navigation (tabs + stacks), providers
AuthContext.js           persistent login (AsyncStorage)
ThemeContext.js          light/dark theme tokens
components/              ui.js (buttons, cards, badges, breathing orb) · FeedbackSheet.js · Player.js (audio)
screens/                 Login · Home · VitalSigns · TherapySession · MusicLibrary · History
                         WeeklyReport · Specialists · Profile · Settings · (ECGMonitor — not linked)
services/api.js          axios client + helpers
```

## Tips
- Same Wi-Fi is required for a physical phone.
- `npx expo install --fix` aligns Expo package versions.
- See [USER_GUIDE.md](../../USER_GUIDE.md) for how to use each screen.
