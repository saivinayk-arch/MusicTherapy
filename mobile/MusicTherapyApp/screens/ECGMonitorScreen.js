import React, { useState, useEffect, useRef, useMemo } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import Text from '../components/Text';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../ThemeContext';
import { API_HOST } from '../services/api';
import { Eyebrow, Hairline, PrimaryButton, space, type } from '../components/ui';

const WS_PORT = 5001;
const WAVE_POINTS = 120;     // samples kept on screen (about 5 seconds at 250 Hz, drawn every 2nd sample)
const WAVE_HEIGHT = 140;

const median = (arr) => {
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};

// Live ECG from the AD8232 sensor via arduino/ecg_bridge.py (or its --simulate mode)
export default function ECGMonitorScreen({ navigation }) {
  const { colors } = useTheme();
  const [status, setStatus] = useState('connecting');   // connecting | connected | disconnected
  const [bpm, setBpm] = useState(null);
  const [leadsOff, setLeadsOff] = useState(false);
  const [source, setSource] = useState(null);
  const [wave, setWave] = useState(() => new Array(WAVE_POINTS).fill(0));
  const recent = useRef([]);                              // last few BPM readings, for a steady value

  useEffect(() => {
    let ws;
    let retry;
    let alive = true;

    const connect = () => {
      if (!alive) return;
      setStatus('connecting');
      ws = new WebSocket(`ws://${API_HOST}:${WS_PORT}`);

      ws.onopen = () => alive && setStatus('connected');

      ws.onmessage = (e) => {
        if (!alive) return;
        let msg;
        try { msg = JSON.parse(e.data); } catch (err) { msg = { bpm: Number(e.data) || null, leadsOff: false, samples: [] }; }
        setSource(msg.source || null);
        setLeadsOff(!!msg.leadsOff);
        if (msg.leadsOff || !msg.bpm) {
          if (msg.leadsOff) recent.current = [];
          setBpm(null);
        } else {
          recent.current = [...recent.current, msg.bpm].slice(-8);
          setBpm(median(recent.current));
        }
        if (Array.isArray(msg.samples) && msg.samples.length) {
          setWave((prev) => {
            const next = prev.concat(msg.samples.filter((_, i) => i % 2 === 0));   // draw every 2nd sample
            return next.slice(-WAVE_POINTS);
          });
        }
      };

      ws.onerror = () => {};                               // onclose handles the retry
      ws.onclose = () => {
        if (!alive) return;
        setStatus('disconnected');
        setBpm(null);
        retry = setTimeout(connect, 3000);
      };
    };

    connect();
    return () => { alive = false; clearTimeout(retry); if (ws) ws.close(); };
  }, []);

  const statusInfo = useMemo(() => {
    if (status !== 'connected') return { text: status === 'connecting' ? 'Connecting to the sensor bridge…' : 'Bridge not reachable. Retrying…', color: colors.textSecondary };
    if (leadsOff) return { text: 'Electrodes not attached', color: colors.error };
    if (!bpm) return { text: 'Reading your heartbeat…', color: colors.primary };
    return { text: source === 'simulated' ? 'Simulated signal (demo mode)' : 'Live from AD8232 sensor', color: colors.success };
  }, [status, leadsOff, bpm, source, colors]);

  const canUse = status === 'connected' && !leadsOff && !!bpm;

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Eyebrow>Live ECG</Eyebrow>
      <Text style={{ color: colors.text, fontSize: 36, fontWeight: '600', marginTop: 4, marginBottom: space.l }}>Heart rhythm</Text>

      <View style={styles.statusRow}>
        <View style={[styles.dot, { backgroundColor: statusInfo.color }]} />
        <Text style={{ color: statusInfo.color, fontSize: 13, fontWeight: '500' }}>{statusInfo.text}</Text>
      </View>

      <Hairline style={{ marginTop: space.l }} />
      <View style={styles.bpmBlock}>
        <Text style={{ color: colors.text, fontSize: 84, fontFamily: 'Inter_400Regular', letterSpacing: -3 }}>{bpm ?? '--'}</Text>
        <Text style={[type.caption, { color: colors.textSecondary }]}>Beats per minute</Text>
      </View>
      <Hairline />

      {/* Waveform: one thin bar per sample, centred on the baseline */}
      <View style={[styles.wave, { height: WAVE_HEIGHT }]} accessible accessibilityLabel="Live ECG waveform">
        {wave.map((v, i) => {
          const h = Math.max(2, Math.min(WAVE_HEIGHT, Math.abs(v) * (WAVE_HEIGHT / 2)));
          return (
            <View key={i} style={styles.waveSlot}>
              <View style={{ width: 2, height: h, borderRadius: 1, backgroundColor: leadsOff || status !== 'connected' ? colors.border : colors.primary, transform: [{ translateY: v >= 0 ? -h / 2 + 1 : h / 2 - 1 }] }} />
            </View>
          );
        })}
      </View>
      <Hairline />

      <PrimaryButton
        title="Use this heart rate"
        icon="heart-outline"
        disabled={!canUse}
        onPress={() => navigation.navigate('VitalSigns', { heartRate: bpm })}
        style={{ marginTop: space.xl, alignSelf: 'stretch' }}
      />
      <Text style={{ color: colors.textSecondary, fontSize: 12, textAlign: 'center', marginTop: 10 }}>
        Fills the heart-rate field on the vital signs form.
      </Text>

      <View style={[styles.help, { backgroundColor: colors.accent, borderColor: colors.border }]}>
        <Ionicons name="hardware-chip-outline" size={20} color={colors.primary} />
        <View style={{ flex: 1, marginLeft: space.m }}>
          <Eyebrow>No signal?</Eyebrow>
          <Text style={{ color: colors.text, fontSize: 13, lineHeight: 20, marginTop: 4 }}>
            Start the sensor bridge on the computer running the API:{'\n'}
            python arduino/ecg_bridge.py{'\n'}
            No hardware? Add --simulate for a demo signal. Educational use only, not a medical device.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 28, paddingTop: 20, paddingBottom: 60 },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  bpmBlock: { alignItems: 'center', paddingVertical: 28 },
  wave: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden' },
  waveSlot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  help: { flexDirection: 'row', alignItems: 'flex-start', padding: 16, borderWidth: 1, borderRadius: 12, marginTop: 36 },
});
