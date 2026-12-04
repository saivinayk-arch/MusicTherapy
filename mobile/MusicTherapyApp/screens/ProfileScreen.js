import React, { useState, useContext, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { View, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import Text from '../components/Text';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getPatient, getErrorMessage } from '../services/api';
import { AuthContext } from '../AuthContext';
import { useTheme } from '../ThemeContext';
import { Eyebrow, Hairline, PrimaryButton, space, type } from '../components/ui';

const getInitials = (name) => (name ? name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2) : '');

// 2004-04-15 -> 15 April 2004
const prettyDate = (iso) => {
  if (!iso) return 'Not set';
  const d = new Date(`${iso}T00:00:00`);
  return isNaN(d) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};

const parseMaybeJson = (value, fallback) => {
  if (typeof value !== 'string') return value ?? fallback;
  try { return JSON.parse(value); } catch (e) { return fallback; }
};

export default function ProfileScreen({ navigation }) {
  const { colors } = useTheme();
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const { patientId, setPatientId } = useContext(AuthContext);

  const fetchPatient = async () => {
    try {
      setLoading(true);
      setPatient(await getPatient(patientId));
      setLoadError(null);
    } catch (error) {
      // Expected when the saved login belongs to another database: sign out quietly
      if (error?.response?.status === 404) { setPatientId(null); return; }
      console.error(error);
      setLoadError(getErrorMessage(error, 'Could not load your profile.'));
    } finally {
      setLoading(false);
    }
  };

  // Refetch whenever the tab is focused so edits made elsewhere show up
  useFocusEffect(useCallback(() => { if (patientId) fetchPatient(); }, [patientId]));

  if (!loading && !patient) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.error, textAlign: 'center', paddingHorizontal: 30 }}>{loadError}</Text>
        <PrimaryButton title="Try again" onPress={fetchPatient} style={{ marginTop: space.xl, alignSelf: 'stretch', marginHorizontal: 60 }} />
        <TouchableOpacity onPress={() => setPatientId(null)} style={{ marginTop: space.l }}>
          <Text style={{ color: colors.textSecondary }}>Log out</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (loading && !patient) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  }

  const medical = parseMaybeJson(patient.medical_history, {});
  const foot = parseMaybeJson(patient.foot_related_issues, []);
  const footList = Array.isArray(foot) ? foot : [];

  const details = [
    ['Date of birth', prettyDate(patient.date_of_birth)],
    ['Age', patient.age ?? 'Not set'],
    ['Gender', patient.gender || 'Not specified'],
    ['Phone', patient.phone || 'Not specified'],
    ['Email', patient.email],
  ];

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <TouchableOpacity
        style={styles.settingsBtn}
        onPress={() => navigation.navigate('Home', { screen: 'Settings' })}
        accessibilityRole="button"
        accessibilityLabel="Settings"
      >
        <Ionicons name="settings-outline" size={22} color={colors.text} />
      </TouchableOpacity>

      <View style={styles.identity}>
        <View style={[styles.avatar, { borderColor: colors.primary }]}>
          <Text style={{ color: colors.primary, fontSize: 34, fontWeight: '600' }}>{getInitials(patient.name)}</Text>
        </View>
        <Text style={{ color: colors.text, fontSize: 32, fontWeight: '600', marginTop: space.l, textAlign: 'center' }}>{patient.name}</Text>
        <Text style={[type.caption, { color: colors.textSecondary, marginTop: 6 }]}>Patient ID · {patient.patient_id}</Text>
      </View>

      <Eyebrow style={styles.sectionLabel}>Details</Eyebrow>
      <Hairline />
      {details.map(([label, value]) => (
        <View key={label}>
          <View style={styles.row}>
            <Text style={{ color: colors.textSecondary, fontSize: 14 }}>{label}</Text>
            <Text style={{ color: colors.text, fontSize: 15, fontWeight: '500', flexShrink: 1, textAlign: 'right', marginLeft: space.l }}>{String(value)}</Text>
          </View>
          <Hairline />
        </View>
      ))}

      <Eyebrow style={styles.sectionLabel}>Medical history</Eyebrow>
      <Hairline />
      {Object.keys(medical).length === 0 ? (
        <View style={styles.row}><Text style={{ color: colors.textSecondary, fontStyle: 'italic' }}>Nothing recorded.</Text></View>
      ) : (
        Object.entries(medical).map(([condition, severity]) => (
          <View key={condition}>
            <View style={styles.row}>
              <Text style={{ color: colors.text, fontSize: 15, fontWeight: '500' }}>{condition}</Text>
              <Text style={{ color: colors.textSecondary, fontSize: 14 }}>{String(severity)}</Text>
            </View>
            <Hairline />
          </View>
        ))
      )}

      <Eyebrow style={styles.sectionLabel}>Foot health</Eyebrow>
      <Hairline />
      {footList.length === 0 ? (
        <View style={styles.row}><Text style={{ color: colors.textSecondary, fontStyle: 'italic' }}>No foot-related issues reported.</Text></View>
      ) : (
        footList.map((issue, i) => (
          <View key={`${issue}-${i}`}>
            <View style={styles.row}><Text style={{ color: colors.text, fontSize: 15 }}>{issue}</Text></View>
            <Hairline />
          </View>
        ))
      )}

      <PrimaryButton title="Log out" variant="outline" onPress={() => setPatientId(null)} style={{ marginTop: 40, alignSelf: 'stretch' }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { paddingHorizontal: 28, paddingBottom: 60, paddingTop: 12 },
  settingsBtn: { alignSelf: 'flex-end', padding: 8 },
  identity: { alignItems: 'center', marginBottom: 12 },
  avatar: { width: 96, height: 96, borderRadius: 48, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  sectionLabel: { marginTop: 36, marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16 },
});
