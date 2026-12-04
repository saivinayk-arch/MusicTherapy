import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Image, Alert } from 'react-native';
import Text from '../components/Text';
import { Ionicons } from '@expo/vector-icons';
import { endTherapySession, getErrorMessage } from '../services/api';
import { useTheme } from '../ThemeContext';
import { BreathingOrb, Badge, Eyebrow, Hairline, PrimaryButton, space, type } from '../components/ui';
import FeedbackSheet from '../components/FeedbackSheet';
import { usePlayer } from '../components/Player';

const formatTime = (totalSeconds) => {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export default function TherapySessionScreen({ route, navigation }) {
  const { colors } = useTheme();
  const { sessionData } = route.params;
  const [startTime] = useState(Date.now());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [loading, setLoading] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const { currentId, playing, toggle, stop } = usePlayer();

  // Stop music when leaving the session screen
  useEffect(() => stop, [stop]);

  const tracks = Array.isArray(sessionData.recommended_tracks) ? sessionData.recommended_tracks : [];
  const specialists = Array.isArray(sessionData.specialists) ? sessionData.specialists : [];
  const vitals = sessionData.vital_signs || {};

  useEffect(() => {
    const interval = setInterval(() => setElapsedSeconds(Math.floor((Date.now() - startTime) / 1000)), 1000);
    return () => clearInterval(interval);
  }, [startTime]);

  const handleComplete = async (feedback = {}) => {
    setLoading(true);
    const durationMinutes = Math.max(1, Math.floor((Date.now() - startTime) / 60000));
    try {
      await endTherapySession(sessionData.session_id, durationMinutes, sessionData.foot_massage_recommended, feedback);
      setSheetOpen(false);
      navigation.navigate('HomeMain');
    } catch (e) {
      Alert.alert('Session not saved', getErrorMessage(e, 'Failed to save session.'));
    } finally {
      setLoading(false);
    }
  };

  const Vital = ({ label, value }) => (
    <View style={styles.vital}>
      <Text style={{ color: colors.text, fontSize: 22, fontFamily: 'Inter_500Medium' }}>{value ?? '—'}</Text>
      <Text style={[type.caption, { color: colors.textSecondary, marginTop: 2 }]}>{label}</Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Timer + breathing */}
        <View style={styles.top}>
          <Eyebrow>Active session</Eyebrow>
          <Text style={{ color: colors.text, fontSize: 64, fontFamily: 'Inter_400Regular', letterSpacing: -2, marginVertical: 6 }}>{formatTime(elapsedSeconds)}</Text>
          <BreathingOrb size={150} />
          <Text style={[type.caption, { color: colors.textSecondary, marginTop: 14 }]}>{sessionData.session_id}</Text>
        </View>

        {/* Anxiety analysis */}
        <Hairline />
        <View style={styles.analysisHead}>
          <Text style={{ color: colors.text, fontSize: 24, fontWeight: '600' }}>Anxiety analysis</Text>
          <Badge level={sessionData.anxiety_level} />
        </View>
        <View style={styles.vitalsRow}>
          <Vital label="BPM" value={vitals.heart_rate} />
          <Vital label="BP" value={vitals.blood_pressure} />
          <Vital label="GSR" value={vitals.gsr_value} />
          <Vital label="TEMP °F" value={vitals.body_temperature} />
        </View>
        <Hairline />

        {/* Playlist */}
        <Eyebrow style={{ marginTop: space.xxl, marginBottom: space.s }}>Your playlist</Eyebrow>
        <Hairline />
        {tracks.map((item, idx) => {
          const active = currentId === item.spotify_track_id && playing;
          return (
            <View key={item.spotify_track_id || idx}>
              <TouchableOpacity style={styles.track} onPress={() => toggle(item)} accessibilityRole="button" accessibilityLabel={`${active ? 'Pause' : 'Play'} ${item.title}`} activeOpacity={0.6}>
                {item.album_art_url ? (
                  <Image source={{ uri: item.album_art_url }} style={styles.art} />
                ) : (
                  <View style={[styles.art, { backgroundColor: colors.accent, justifyContent: 'center', alignItems: 'center' }]}>
                    <Ionicons name="musical-notes-outline" size={22} color={colors.primary} />
                  </View>
                )}
                <View style={{ flex: 1, marginHorizontal: space.l }}>
                  <Text style={{ color: colors.text, fontSize: 15, fontWeight: '500' }} numberOfLines={1}>{item.title}</Text>
                  <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 2 }} numberOfLines={1}>
                    {item.artist}{item.duration ? ` · ${formatTime(item.duration)}` : ''}
                  </Text>
                </View>
                <Ionicons name={active ? 'pause-circle-outline' : 'play-circle-outline'} size={34} color={colors.primary} />
              </TouchableOpacity>
              <Hairline />
            </View>
          );
        })}

        {specialists.length > 0 && (
          <View style={{ marginTop: space.xxl }}>
            <Eyebrow style={{ color: colors.error }}>Specialist support</Eyebrow>
            <Text style={{ color: colors.text, fontSize: 24, fontWeight: '600', marginTop: 4, marginBottom: 6 }}>Consider speaking to someone</Text>
            <Text style={[type.body, { color: colors.textSecondary, marginBottom: space.l }]}>
              Based on your vitals, these specialists in Mumbai may help.
            </Text>
            <Hairline />
            {specialists.map((doc, idx) => (
              <View key={idx}>
                <View style={{ paddingVertical: 16 }}>
                  <Text style={{ color: colors.text, fontSize: 16, fontWeight: '500' }}>{doc.name}</Text>
                  <Text style={{ color: colors.primary, fontSize: 13, marginTop: 2 }}>{doc.specialty}</Text>
                  <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 4 }}>{doc.hospital} · {doc.phone}</Text>
                </View>
                <Hairline />
              </View>
            ))}
          </View>
        )}

        <PrimaryButton title="Finish session" onPress={() => setSheetOpen(true)} disabled={loading} style={{ marginTop: 40, alignSelf: 'stretch' }} />
      </ScrollView>

      <FeedbackSheet visible={sheetOpen} saving={loading} onSubmit={handleComplete} onSkip={() => handleComplete({})} />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 28, paddingTop: 12, paddingBottom: 60 },
  top: { alignItems: 'center', paddingBottom: 28 },
  analysisHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 22, paddingBottom: 6 },
  vitalsRow: { flexDirection: 'row', paddingVertical: 18 },
  vital: { flex: 1, alignItems: 'flex-start' },
  note: { flexDirection: 'row', alignItems: 'flex-start', padding: 16, borderWidth: 1, borderRadius: 12, marginTop: 24 },
  track: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  art: { width: 54, height: 54, borderRadius: 8 },
});
