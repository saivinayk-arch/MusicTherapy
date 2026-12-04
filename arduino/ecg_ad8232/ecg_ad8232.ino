/*
 * AD8232 ECG sensor -> serial stream (Arduino Uno / Nano / Mega)
 *
 * Streams one ECG sample every 4 ms (250 Hz) over USB serial at 115200 baud:
 *
 *     <millis>,<adc>        e.g.  120344,538     (adc is 0-1023)
 *     !                     sent ~10x/second while an electrode is not attached
 *     # ...                 comment/startup lines (ignored by the bridge)
 *
 * Wiring (AD8232 breakout -> Arduino):
 *     3.3V   -> 3.3V
 *     GND    -> GND
 *     OUTPUT -> A0
 *     LO+    -> D10
 *     LO-    -> D11
 *     SDN    -> (leave unconnected)
 *
 * Heart-rate detection is NOT done here: arduino/ecg_bridge.py reads this stream,
 * finds the R peaks and forwards the BPM to the mobile app.
 *
 * SAFETY: this is a learning/demo project, not a medical device. Power the laptop from
 * its battery (unplug the charger) or use a USB isolator while electrodes are on your body.
 */

const int PIN_ECG      = A0;
const int PIN_LO_PLUS  = 10;
const int PIN_LO_MINUS = 11;

const unsigned long SAMPLE_INTERVAL_US = 4000UL;   // 250 samples per second
const uint8_t       LEADS_OFF_EVERY    = 25;       // report "!" every 25 ticks (~10 Hz)

unsigned long nextSampleUs;
uint8_t       leadsOffTicks = 0;

void setup() {
  Serial.begin(115200);
  pinMode(PIN_LO_PLUS, INPUT);
  pinMode(PIN_LO_MINUS, INPUT);
  nextSampleUs = micros();
  Serial.println(F("# AD8232 ECG ready: 250 Hz, format millis,adc"));
}

void loop() {
  unsigned long now = micros();

  // Wait for the next sample tick (the signed subtraction survives micros() rollover)
  if ((long)(now - nextSampleUs) < 0) {
    return;
  }
  nextSampleUs += SAMPLE_INTERVAL_US;

  // If we fell far behind (e.g. a slow serial write), re-sync instead of bursting
  if ((long)(now - nextSampleUs) > (long)(10UL * SAMPLE_INTERVAL_US)) {
    nextSampleUs = now + SAMPLE_INTERVAL_US;
  }

  // Lead-off detection: either LO pin goes HIGH when an electrode is disconnected
  if (digitalRead(PIN_LO_PLUS) == HIGH || digitalRead(PIN_LO_MINUS) == HIGH) {
    if (++leadsOffTicks >= LEADS_OFF_EVERY) {
      leadsOffTicks = 0;
      Serial.println('!');
    }
    return;
  }
  leadsOffTicks = 0;

  int value = analogRead(PIN_ECG);
  Serial.print(millis());
  Serial.print(',');
  Serial.println(value);
}
