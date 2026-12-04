import React, { useState, useEffect, useContext } from 'react';
import { View, TextInput, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Switch } from 'react-native';
import Text from '../components/Text';
import { savePhysiologicalData, getPatient, getErrorMessage } from '../services/api';
import { AuthContext } from '../AuthContext';
import { useTheme } from '../ThemeContext';
import { PrimaryButton, Eyebrow, space } from '../components/ui';

export default function VitalSignsScreen({ navigation, route }) {
  const { colors } = useTheme();
  const { patientId } = useContext(AuthContext);

  const [heartRate, setHeartRate] = useState('');
  const [systolicBP, setSystolicBP] = useState('');
  const [diastolicBP, setDiastolicBP] = useState('');
  const [bodyTemp, setBodyTemp] = useState('');
  const [spo2, setSpo2] = useState('');
  const [gsrValue, setGsrValue] = useState('4.5');
  const [footIssueFlag, setFootIssueFlag] = useState(false);
  const [patient, setPatient] = useState(null);

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  // Heart rate measured on the ECG screen
  useEffect(() => {
    const hr = route?.params?.heartRate;
    if (hr) setHeartRate(String(hr));
  }, [route?.params?.heartRate]);

  // Fetch patient profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await getPatient(patientId);
        setPatient(data);
      } catch (error) {
        console.error('Error fetching patient profile:', error);
      } finally {
        setFetching(false);
      }
    };
    fetchProfile();
  }, [patientId]);

  const handleSave = async () => {
    if (!heartRate || !systolicBP || !diastolicBP || !bodyTemp || !spo2 || !gsrValue) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    const ranges = [
      ['Heart rate', heartRate, 20, 250, 'BPM'],
      ['SpO2', spo2, 50, 100, '%'],
      ['Systolic BP', systolicBP, 50, 260, 'mmHg'],
      ['Diastolic BP', diastolicBP, 30, 160, 'mmHg'],
      ['Body temperature', bodyTemp, 90, 110, '°F'],
      ['GSR', gsrValue, 0, 100, 'µS'],
    ];
    for (const [label, raw, min, max, unit] of ranges) {
      const n = Number(raw);
      if (!Number.isFinite(n) || n < min || n > max) {
        Alert.alert('Check your reading', `${label} should be a number between ${min} and ${max} ${unit}.`);
        return;
      }
    }
    if (Number(diastolicBP) >= Number(systolicBP)) {
      Alert.alert('Check your reading', 'Diastolic BP must be lower than systolic BP.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        patient_id: patientId,
        heart_rate: Math.round(Number(heartRate)),
        systolic_bp: Math.round(Number(systolicBP)),
        diastolic_bp: Math.round(Number(diastolicBP)),
        gsr_value: Number(gsrValue),
        body_temperature: Number(bodyTemp),
        spo2: Math.round(Number(spo2)),
        foot_issue_flag: footIssueFlag
      };

      await savePhysiologicalData(payload);
      Alert.alert('Success', 'Vital signs saved successfully.', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (error) {
      Alert.alert('Error', getErrorMessage(error, 'Failed to save vital signs.'));
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.infoText, { color: colors.textSecondary }]}>
        Enter your current readings to evaluate anxiety level before starting therapy.
      </Text>

      {/* Profile Data (Read-only) */}
      <View style={[styles.profileDataCard, { backgroundColor: colors.accent, borderColor: colors.primary }]}>
        <View style={styles.profileItem}>
          <Text style={[styles.profileLabel, { color: colors.primary }]}>Height</Text>
          <Text style={[styles.profileValue, { color: colors.text }]}>{patient?.height ? `${patient.height} cm` : '170 cm'}</Text>
        </View>
        <View style={styles.profileItem}>
          <Text style={[styles.profileLabel, { color: colors.primary }]}>Weight</Text>
          <Text style={[styles.profileValue, { color: colors.text }]}>{patient?.weight ? `${patient.weight} kg` : '65 kg'}</Text>
        </View>
      </View>

      <PrimaryButton title="Measure heart rate with ECG sensor" variant="outline" icon="pulse-outline" onPress={() => navigation.navigate('ECGMonitor')} style={{ marginBottom: 20 }} />

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
            <Text style={[styles.label, { color: colors.text, marginBottom: 2 }]}>Heart Rate (BPM)</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 11, marginBottom: 6 }}>Typical 60–100</Text>
            <TextInput
              style={[styles.input, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
              placeholder="72"
              placeholderTextColor={colors.textSecondary}
              keyboardType="number-pad"
              value={heartRate}
              onChangeText={setHeartRate}
            />
          </View>
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <Text style={[styles.label, { color: colors.text, marginBottom: 2 }]}>O2 Meter (SpO2%)</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 11, marginBottom: 6 }}>Typical 95–100</Text>
            <TextInput
              style={[styles.input, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
              placeholder="98"
              placeholderTextColor={colors.textSecondary}
              keyboardType="number-pad"
              value={spo2}
              onChangeText={setSpo2}
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
            <Text style={[styles.label, { color: colors.text, marginBottom: 2 }]}>Systolic BP (mmHg)</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 11, marginBottom: 6 }}>Typical 90–120</Text>
            <TextInput
              style={[styles.input, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
              placeholder="120"
              placeholderTextColor={colors.textSecondary}
              keyboardType="number-pad"
              value={systolicBP}
              onChangeText={setSystolicBP}
            />
          </View>
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <Text style={[styles.label, { color: colors.text, marginBottom: 2 }]}>Diastolic BP (mmHg)</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 11, marginBottom: 6 }}>Typical 60–80</Text>
            <TextInput
              style={[styles.input, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
              placeholder="80"
              placeholderTextColor={colors.textSecondary}
              keyboardType="number-pad"
              value={diastolicBP}
              onChangeText={setDiastolicBP}
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
            <Text style={[styles.label, { color: colors.text, marginBottom: 2 }]}>Body Temp (°F)</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 11, marginBottom: 6 }}>Typical 97–99</Text>
            <TextInput
              style={[styles.input, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
              placeholder="98.6"
              placeholderTextColor={colors.textSecondary}
              keyboardType="decimal-pad"
              value={bodyTemp}
              onChangeText={(t) => setBodyTemp(t.replace(',', '.'))}
            />
          </View>
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <Text style={[styles.label, { color: colors.text, marginBottom: 2 }]}>GSR Value (µS)</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 11, marginBottom: 6 }}>Higher = more stress</Text>
            <TextInput
              style={[styles.input, { borderColor: colors.border, backgroundColor: colors.background, color: colors.text }]}
              placeholder="4.5"
              placeholderTextColor={colors.textSecondary}
              keyboardType="decimal-pad"
              value={gsrValue}
              onChangeText={(t) => setGsrValue(t.replace(',', '.'))}
            />
          </View>
        </View>

        <View style={styles.switchRow}>
          <Text style={[styles.label, { color: colors.text }]}>Current Foot Related Issue?</Text>
          <View style={styles.switchContainer}>
            <Text style={{ marginRight: 10, color: footIssueFlag ? colors.textSecondary : colors.primary, fontWeight: 'bold' }}>No</Text>
            <Switch
              trackColor={{ false: "#767577", true: colors.primary }}
              thumbColor={footIssueFlag ? colors.accent : "#f4f3f4"}
              onValueChange={setFootIssueFlag}
              value={footIssueFlag}
            />
            <Text style={{ marginLeft: 10, color: footIssueFlag ? colors.primary : colors.textSecondary, fontWeight: 'bold' }}>Yes</Text>
          </View>
        </View>
      </View>

      <PrimaryButton title="Save vital signs" onPress={handleSave} loading={loading} style={{ marginBottom: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, paddingTop: 12 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  infoText: { fontSize: 14, marginBottom: 20, fontStyle: 'italic' },
  profileDataCard: { flexDirection: 'row', borderRadius: 12, padding: 15, marginBottom: 20, borderWidth: 1 },
  profileItem: { flex: 1, alignItems: 'center' },
  profileLabel: { fontSize: 12, textTransform: 'uppercase', marginBottom: 4 },
  profileValue: { fontSize: 18, fontWeight: 'bold' },
  card: { borderRadius: 14, padding: 20, marginBottom: 28, borderWidth: 1, borderColor: 'rgba(128,128,128,0.2)' },
  inputGroup: { marginBottom: 15 },
  row: { flexDirection: 'row' },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  input: { borderWidth: 1, borderRadius: 8, padding: 12, fontSize: 16, fontFamily: 'Inter_400Regular' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  switchContainer: { flexDirection: 'row', alignItems: 'center' },
  buttonContainer: { marginBottom: 40 },
  button: { padding: 18, borderRadius: 25, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});