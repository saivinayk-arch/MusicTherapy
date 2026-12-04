# ECG sensor (AD8232) → app

Reads a real single-lead ECG with an **AD8232** module on an Arduino, finds the heartbeats, and shows the live
waveform and heart rate in the app. One tap copies the measured BPM into the vital-signs form.

```
AD8232 ──► Arduino (ecg_ad8232.ino) ──USB serial──► ecg_bridge.py ──WebSocket :5001──► app (Live ECG screen)
            250 samples/s                            R-peak → BPM                         waveform + "Use this heart rate"
```

> ⚠️ **Educational project, not a medical device.** Do not use it to diagnose or monitor any condition.
> **Safety:** while electrodes are on your body, run the laptop on **battery power** (unplug the charger) or use a
> USB isolator. Never connect the electrodes while the board is powered from a mains-connected supply.

## Hardware
| Part | Notes |
|---|---|
| Arduino Uno / Nano / Mega | any 5 V board with an analog input |
| AD8232 ECG module | with the 3.5 mm lead cable |
| 3 disposable ECG electrodes | RA, LA, RL (colour-coded on the cable) |

### Wiring
| AD8232 | Arduino |
|---|---|
| 3.3V | 3.3V |
| GND | GND |
| OUTPUT | A0 |
| LO+ | D10 |
| LO- | D11 |
| SDN | not connected |

Electrode placement: **RA** right shoulder/chest, **LA** left shoulder/chest, **RL** lower right abdomen (reference).
Keep still and relaxed while measuring; muscle movement adds noise.

## 1. Flash the Arduino
1. Install the [Arduino IDE](https://www.arduino.cc/en/software).
2. Open `arduino/ecg_ad8232/ecg_ad8232.ino`, pick your board and port, and click **Upload**.
3. Open the Serial Monitor at **115200 baud**. You should see `# AD8232 ECG ready…` then lines like `120344,538`.
   If electrodes are not attached you will see `!` instead.

The sketch only streams samples (`millis,adc` at 250 Hz). The heart-rate maths happens in the bridge.
> The sketch uses only standard Arduino functions, but it was written without a board to hand: if you find a
> problem when you first flash it, please report it.

## 2. Run the bridge (on the computer that runs the API)
```bash
cd arduino
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python ecg_bridge.py                 # auto-detects the Arduino
```
Other options:
```bash
python ecg_bridge.py --list-ports                       # see serial ports
python ecg_bridge.py --port /dev/cu.usbmodem1101        # choose the port yourself
python ecg_bridge.py --simulate                         # NO hardware: realistic demo ECG at ~72 BPM
```
Close the Arduino Serial Monitor first: only one program can use the port.

## 3. Use it in the app
**Home → Log vitals → "Measure heart rate with ECG sensor"**. The screen connects automatically (it uses the same
computer address as the API, port 5001). When the status shows *Live from AD8232 sensor* and a BPM appears, tap
**Use this heart rate**.

## Message format (bridge → app)
About 10 JSON messages per second:
```json
{"bpm": 72, "leadsOff": false, "samples": [-0.02, 0.01, 0.8], "source": "serial", "ts": 1733150000.1}
```
`bpm` is `null` until ~4 beats were seen or while the electrodes are off; `samples` are normalised to about ±1.

## How the heart rate is found
Baseline removal → adaptive threshold (≈55 % of the recent R-peak height) → peak confirmation → refractory period
of 300 ms → median of the last 6 R–R intervals (limits 40–200 BPM). Tested on synthetic ECGs from 48 to 170 BPM
with noise and baseline drift (all within 3 BPM).

## Troubleshooting
| Problem | Fix |
|---|---|
| App says *Bridge not reachable* | Start `ecg_bridge.py`; the phone and computer must be on the same Wi-Fi; allow Python through the firewall |
| `No Arduino serial port found` | Plug in the board, run `--list-ports`, then pass `--port` |
| *Electrodes not attached* | Check the three electrodes and the lead cable; clean and dry the skin |
| No BPM / jumpy BPM | Keep still; move the electrodes away from muscle; sit away from mains cables and chargers |
| Port busy | Close the Arduino IDE Serial Monitor |
