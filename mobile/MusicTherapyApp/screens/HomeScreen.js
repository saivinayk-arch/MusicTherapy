import React, { useState, useEffect, useContext } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, RefreshControl, Alert } from 'react-native';
import Text from '../components/Text';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getPatient, startTherapySession, getErrorMessage } from '../services/api';
import { AuthContext } from '../AuthContext';
import { useTheme } from '../ThemeContext';
import { BreathingOrb, PrimaryButton, Eyebrow, Hairline, greeting, space, type } from '../components/ui';

const getInitials = (name) => {
  if (!name) return '';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
};

const ACTIONS = [
  { title: 'Log vitals', hint: 'Heart rate, blood pressure, GSR', icon: 'pulse-outline', route: 'VitalSigns' },
  { title: 'History', hint: 'Your past sessions', icon: 'time-outline', route: 'History' },
  { title: 'Specialists', hint: 'Therapists and doctors in Mumbai', icon: 'medkit-outline', route: 'Specialists' },
  { title: 'Weekly report', hint: 'Progress and insights', icon: 'stats-chart-outline', route: 'WeeklyReport' },
];

export default function HomeScreen({ navigation }) {
  const { colors } = useTheme();

  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const { patientId, setPatientId } = useContext(AuthContext);

  const loadData = async () => {
    try {
      const data = await getPatient(patientId);
      setPatient(data);
      setLoadError(null);
    } catch (error) {
      // Expected when the saved login belongs to another database: sign out quietly
      if (error?.response?.status === 404) { setPatientId(null); return; }
      console.error(error);
      setLoadError(getErrorMessage(error, 'Could not load your dashboard.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (patientId) loadData();
  }, [patientId]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleStartSession = async () => {
    try {
      setSessionLoading(true);
      const sessionData = await startTherapySession(patientId);
      navigation.navigate('TherapySession', { sessionData });
    } catch (error) {
      const noVitals = error?.response?.status === 400;
      Alert.alert(
        noVitals ? 'Vitals needed first' : 'Could not start session',
        getErrorMessage(error, 'Failed to start session.'),
        noVitals ? [{ text: 'Not now', style: 'cancel' }, { text: 'Log vitals', onPress: () => navigation.navigate('VitalSigns') }] : undefined
      );
    } finally {
      setSessionLoading(false);
    }
  };

  if (!loading && !patient) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Ionicons name="cloud-offline-outline" size={48} color={colors.primary} />
        <Text style={[type.title, { color: colors.text, marginTop: space.l }]}>Can't reach the server</Text>
        <Text style={[type.body, { color: colors.textSecondary, textAlign: 'center', marginTop: 6, paddingHorizontal: 40 }]}>{loadError}</Text>
        <PrimaryButton title="Try again" icon="refresh" onPress={() => { setLoading(true); loadData(); }} style={{ marginTop: space.xl, alignSelf: 'stretch', marginHorizontal: 48 }} />
        <TouchableOpacity onPress={() => setPatientId(null)} style={{ marginTop: space.l }}>
          <Text style={{ color: colors.textSecondary }}>Sign out</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (loading || !patient) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  }

  const firstName = (patient.name || '').split(' ')[0];

  return (
    <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Eyebrow>{greeting()}</Eyebrow>
            <Text style={[type.display, { color: colors.text, marginTop: 4 }]} numberOfLines={1}>{firstName}</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('Profile')} accessibilityRole="button" accessibilityLabel="Open profile">
            <View style={[styles.avatar, { borderColor: colors.primary }]}>
              <Text style={{ color: colors.primary, fontSize: 22, fontWeight: '600' }}>{getInitials(patient.name)}</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Hero */}
        <View style={styles.hero}>
          <BreathingOrb size={170} />
          <Text style={[styles.heroTitle, { color: colors.text }]}>A moment for yourself</Text>
          <Text style={[type.body, { color: colors.textSecondary, textAlign: 'center', marginBottom: space.xl, paddingHorizontal: 12 }]}>
            Log your vitals, then begin a session of music chosen for how you feel.
          </Text>
          <PrimaryButton title="Begin therapy" icon="play" onPress={handleStartSession} loading={sessionLoading} style={{ alignSelf: 'stretch' }} />
        </View>

        {/* Quiet list instead of tiles */}
        <Eyebrow style={{ marginTop: space.xxl, marginBottom: space.s }}>Your wellness</Eyebrow>
        <Hairline />
        {ACTIONS.map((a) => (
          <View key={a.title}>
            <TouchableOpacity
              style={styles.row}
              onPress={() => navigation.navigate(a.route)}
              accessibilityRole="button"
              accessibilityLabel={a.title}
              activeOpacity={0.6}
            >
              <Ionicons name={a.icon} size={24} color={colors.primary} />
              <View style={{ flex: 1, marginLeft: space.l }}>
                <Text style={{ color: colors.text, fontSize: 16, fontWeight: '500' }}>{a.title}</Text>
                <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 2 }}>{a.hint}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
            <Hairline />
          </View>
        ))}

        <Text style={[styles.quote, { color: colors.textSecondary }]}>
          Consistent listening helps ease chronic stress.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { paddingHorizontal: 28, paddingBottom: 48 },
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: 20 },
  avatar: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  hero: { alignItems: 'center', marginTop: 36 },
  heroTitle: { fontSize: 30, fontWeight: '600', marginTop: 18, marginBottom: 8, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 18 },
  quote: { textAlign: 'center', fontSize: 13, marginTop: 36, fontStyle: 'italic' },
});
