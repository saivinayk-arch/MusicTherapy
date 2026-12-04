#!/usr/bin/env python3
"""
ECG bridge: AD8232 (Arduino, USB serial)  ->  heart-rate detection  ->  WebSocket for the app.

    python ecg_bridge.py                 # auto-detect the Arduino's serial port
    python ecg_bridge.py --port /dev/cu.usbmodem1101
    python ecg_bridge.py --simulate      # no hardware: synthetic ECG at ~72 BPM (for demos/tests)
    python ecg_bridge.py --list-ports

The app (screens/ECGMonitorScreen.js) connects to ws://<this machine>:5001 and receives ~10 JSON
messages per second:

    {"bpm": 72, "leadsOff": false, "samples": [-0.02, 0.01, ...], "source": "serial", "ts": 1733150000.1}

"samples" are the newest ECG samples, normalised to roughly -1..1 for drawing the waveform.
"bpm" is null until enough heartbeats have been seen, or when the signal is lost.
"""
import argparse
import asyncio
import json
import math
import random
import statistics
import sys
import threading
import time
from collections import deque

SAMPLE_RATE_HZ = 250
SEND_INTERVAL_S = 0.1


class BpmDetector:
    """Adaptive R-peak detector for a single-lead ECG (works on timestamps in milliseconds)."""

    MIN_RR_MS = 300      # 200 BPM upper bound (also the refractory period)
    MAX_RR_MS = 1500     # 40 BPM lower bound
    STALE_AFTER_MS = 3000

    def __init__(self):
        self.baseline = None
        self.envelope = 1.0          # running estimate of the R-peak amplitude
        self.in_peak = False
        self.peak_value = 0.0
        self.peak_time = 0
        self.last_peak_time = None
        self.rr = deque(maxlen=6)
        self.last_sample_time = 0

    def reset(self):
        self.__init__()

    def feed(self, t_ms, value):
        """Feed one sample; returns the baseline-corrected value (for display)."""
        self.last_sample_time = t_ms
        if self.baseline is None:
            self.baseline = float(value)
        # slow moving average removes the DC offset and baseline wander
        self.baseline += 0.02 * (value - self.baseline)
        x = value - self.baseline

        # envelope: jumps up with big peaks, decays slowly so a weaker signal is still detected
        self.envelope = max(abs(x), self.envelope * 0.9995, 5.0)
        threshold = 0.55 * self.envelope

        if not self.in_peak:
            if x > threshold:
                self.in_peak = True
                self.peak_value, self.peak_time = x, t_ms
        else:
            if x > self.peak_value:
                self.peak_value, self.peak_time = x, t_ms
            elif x < 0.5 * self.peak_value:           # the R wave has passed: confirm the peak
                self.in_peak = False
                self._register_peak(self.peak_time)
        return x

    def _register_peak(self, t_ms):
        if self.last_peak_time is not None:
            rr = t_ms - self.last_peak_time
            if rr < self.MIN_RR_MS:
                return                                  # too soon: T wave / noise, ignore
            if rr <= self.MAX_RR_MS:
                self.rr.append(rr)
            else:
                self.rr.clear()                         # gap too long: start averaging again
        self.last_peak_time = t_ms

    def bpm(self):
        if len(self.rr) < 3:
            return None
        if self.last_peak_time is None or self.last_sample_time - self.last_peak_time > self.STALE_AFTER_MS:
            return None
        return round(60000.0 / statistics.median(self.rr))


class EcgPipeline:
    """Shared state between the data source and the WebSocket broadcaster."""

    def __init__(self, source):
        self.source = source
        self.detector = BpmDetector()
        self.new_samples = []
        self.leads_off = False
        self.connected = False

    def push_sample(self, t_ms, value):
        self.leads_off = False
        x = self.detector.feed(t_ms, value)
        self.new_samples.append(x)

    def push_leads_off(self):
        self.leads_off = True
        self.detector.reset()

    def frame(self):
        env = max(self.detector.envelope, 1.0)
        samples = [round(max(-1.5, min(1.5, s / env)), 3) for s in self.new_samples]
        self.new_samples = []
        return {
            "bpm": None if self.leads_off else self.detector.bpm(),
            "leadsOff": self.leads_off,
            "samples": samples,
            "source": self.source,
            "ts": round(time.time(), 2),
        }


# ---------------------------------------------------------------- data sources

def parse_line(line):
    """'1234,512' -> (1234, 512); '!' -> '!'; anything else (comments, noise) -> None."""
    line = line.strip()
    if line == "!":
        return "!"
    if not line or line.startswith("#") or "," not in line:
        return None
    try:
        t, v = line.split(",", 1)
        value = int(v)
        if not 0 <= value <= 1023:
            return None
        return int(t), value
    except ValueError:
        return None


def find_serial_port():
    from serial.tools import list_ports
    for p in list_ports.comports():
        name = (p.device or "").lower()
        if any(tag in name for tag in ("usbmodem", "usbserial", "ttyusb", "ttyacm", "wchusbserial")):
            return p.device
    return None


async def serial_source(pipeline, port, baud):
    import serial  # pyserial
    loop = asyncio.get_running_loop()
    queue = asyncio.Queue()

    def reader():
        while True:
            try:
                with serial.Serial(port, baud, timeout=1) as ser:
                    print(f"[serial] connected to {port} @ {baud}")
                    pipeline.connected = True
                    ser.reset_input_buffer()
                    while True:
                        raw = ser.readline()
                        if raw:
                            loop.call_soon_threadsafe(queue.put_nowait, raw.decode("ascii", "ignore"))
            except (serial.SerialException, OSError) as exc:
                pipeline.connected = False
                print(f"[serial] {exc}; retrying in 2 s")
                time.sleep(2)

    # daemon thread: an executor thread would block interpreter shutdown (Ctrl+C would hang)
    threading.Thread(target=reader, daemon=True, name="serial-reader").start()
    while True:
        parsed = parse_line(await queue.get())
        if parsed == "!":
            pipeline.push_leads_off()
        elif parsed:
            pipeline.push_sample(*parsed)


def synthetic_ecg(phase):
    """One PQRST beat as a sum of Gaussians; phase 0..1."""
    def g(centre, amp, width):
        return amp * math.exp(-((phase - centre) ** 2) / (2 * width ** 2))
    return g(0.20, 0.15, 0.025) + g(0.37, -0.12, 0.010) + g(0.40, 1.00, 0.012) + g(0.43, -0.25, 0.010) + g(0.65, 0.30, 0.050)


async def simulated_source(pipeline, bpm=72):
    print(f"[simulate] synthetic ECG at ~{bpm} BPM (no hardware)")
    pipeline.connected = True
    start = time.monotonic()
    produced = 0
    phase = 0.0                                   # position inside the current beat (0..1), advanced smoothly
    while True:
        elapsed = time.monotonic() - start
        due = int(elapsed * SAMPLE_RATE_HZ)
        while produced < due:
            t_s = produced / SAMPLE_RATE_HZ
            rate = bpm + 2 * math.sin(t_s / 7.0)  # gentle natural variation in heart rate
            phase = (phase + rate / 60.0 / SAMPLE_RATE_HZ) % 1.0
            value = 512 + 300 * synthetic_ecg(phase) + random.gauss(0, 4)
            pipeline.push_sample(int(t_s * 1000), max(0, min(1023, int(value))))
            produced += 1
        await asyncio.sleep(0.01)


# ------------------------------------------------------------------ WebSocket

async def run_server(pipeline, host, port):
    import websockets
    clients = set()

    async def handler(websocket):
        clients.add(websocket)
        print(f"[ws] app connected: {websocket.remote_address}  ({len(clients)} client(s))")
        try:
            await websocket.wait_closed()
        finally:
            clients.discard(websocket)
            print("[ws] app disconnected")

    async def broadcaster():
        while True:
            await asyncio.sleep(SEND_INTERVAL_S)
            frame = pipeline.frame()
            if not clients:
                continue
            message = json.dumps(frame)
            await asyncio.gather(*(c.send(message) for c in list(clients)), return_exceptions=True)

    async with websockets.serve(handler, host, port):
        print(f"[ws] listening on ws://{host}:{port}  (the app finds this machine automatically)")
        await broadcaster()


async def main_async(args):
    if args.simulate:
        pipeline = EcgPipeline("simulated")
        source = simulated_source(pipeline)
    else:
        port = args.port or find_serial_port()
        if not port:
            sys.exit("No Arduino serial port found. Plug it in, or pass --port, or try --simulate.")
        pipeline = EcgPipeline("serial")
        source = serial_source(pipeline, port, args.baud)
    await asyncio.gather(source, run_server(pipeline, args.host, args.ws_port))


def main():
    parser = argparse.ArgumentParser(description="AD8232 ECG -> WebSocket bridge for the Music Therapy app")
    parser.add_argument("--port", help="serial port, e.g. /dev/cu.usbmodem1101 (default: auto-detect)")
    parser.add_argument("--baud", type=int, default=115200)
    parser.add_argument("--simulate", action="store_true", help="use a synthetic ECG instead of hardware")
    parser.add_argument("--list-ports", action="store_true", help="show serial ports and exit")
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--ws-port", type=int, default=5001)
    args = parser.parse_args()

    if args.list_ports:
        from serial.tools import list_ports
        for p in list_ports.comports():
            print(f"{p.device}\t{p.description}")
        return
    try:
        asyncio.run(main_async(args))
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
