import React, { useState, useContext } from 'react';
import { View, TextInput, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import Text from '../components/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthContext } from '../AuthContext';
import { loginPatient, registerPatient, getErrorMessage } from '../services/api';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../ThemeContext';
import { PrimaryButton, Eyebrow, Hairline, space, type } from '../components/ui';

// Whole years between a YYYY-MM-DD date and today; null when the date is not a real calendar date
const parseDob = (value) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!m) return null;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const birthDate = new Date(year, month - 1, day);
  if (birthDate.getFullYear() !== year || birthDate.getMonth() !== month - 1 || birthDate.getDate() !== day) return null;
  const today = new Date();
  if (birthDate > today) return null;
  let age = today.getFullYear() - year;
  if (today.getMonth() < month - 1 || (today.getMonth() === month - 1 && today.getDate() < day)) age--;
  return age < 120 ? age : null;
};

// Demo accounts for quick access. Fixed values so signing in never changes a saved profile.
const PREDEFINED_USERS = [
  { name: 'Saivinay1', email: 'saivinay1@example.com', gender: 'Male', dob: '2005-03-15', phone: '+91-9876512345' },
  { name: 'Saivinay2', email: 'saivinay2@example.com', gender: 'Male', dob: '2004-03-15', phone: '+91-9820112345' },
  { name: 'Saivinay3', email: 'saivinay3@example.com', gender: 'Male', dob: '2005-03-15', phone: '+91-9134512345' },
];

export default function LoginScreen() {
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Male');
  const [phone, setPhone] = useState('');
  const [height, setHeight] = useState('170');
  const [weight, setWeight] = useState('65');
  const [dateOfBirth, setDateOfBirth] = useState('2001-01-01');
  const [loading, setLoading] = useState(false);
  const { setPatientId } = useContext(AuthContext);

  React.useEffect(() => {
    if (!isRegistering) return;
    const calculatedAge = parseDob(dateOfBirth);
    setAge(calculatedAge === null ? '' : calculatedAge.toString());
  }, [dateOfBirth, isRegistering]);

  const handleQuickSelect = async (user) => {
    setLoading(true);
    setName(user.name);
    setEmail(user.email);

    try {
      const data = await loginPatient(user.email);
      setPatientId(data.patient_id);
    } catch (e) {
      if (e.response?.status !== 404) {
        // Server down / network problem: don't try to create a duplicate account
        Alert.alert("Error", getErrorMessage(e, "Could not sign in."));
        return;
      }
      try {
        const data = await registerPatient({
          name: user.name, age: parseDob(user.dob), gender: user.gender, email: user.email,
          phone: user.phone, date_of_birth: user.dob, height: 175, weight: 70,
          medical_history: { "Anxiety": "Mild" }, foot_related_issues: []
        });
        setPatientId(data.patient_id);
      } catch (err) {
        Alert.alert("Error", getErrorMessage(err, "Could not auto-login"));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleMainAction = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      Alert.alert("Error", "Please enter your email");
      return;
    }

    if (isRegistering && !name.trim()) {
      Alert.alert("Error", "Please enter your name");
      return;
    }

    if (isRegistering && parseDob(dateOfBirth) === null) {
      Alert.alert("Error", "Please enter a valid date of birth as YYYY-MM-DD (not in the future).");
      return;
    }

    setLoading(true);
    try {
      if (isRegistering) {
        const data = await registerPatient({
          name: name.trim(),
          email: cleanEmail,
          age: parseDob(dateOfBirth),
          gender,
          phone,
          date_of_birth: dateOfBirth,
          height: parseFloat(height) || 170.0,
          weight: parseFloat(weight) || 65.0,
          medical_history: { "General": "Initial Registration" },
          foot_related_issues: []
        });
        setPatientId(data.patient_id);
      } else {
        const data = await loginPatient(cleanEmail);
        setPatientId(data.patient_id);
      }
    } catch (e) {
      Alert.alert("Error", getErrorMessage(e, isRegistering ? "Registration failed. Check all fields." : "Login failed. Patient not found with this email."));
    } finally {
      setLoading(false);
    }
  };

  const field = (label, props) => (
    <View style={{ marginBottom: space.l }}>
      <Eyebrow style={{ color: colors.textSecondary, marginBottom: 2 }}>{label}</Eyebrow>
      <TextInput
        placeholderTextColor={colors.textSecondary}
        style={[styles.input, { color: colors.text, borderBottomColor: colors.border, fontFamily: 'Inter_400Regular' }]}
        {...props}
      />
    </View>
  );

  const genderBtn = (g) => (
    <TouchableOpacity
      key={g}
      onPress={() => setGender(g)}
      accessibilityRole="button"
      accessibilityState={{ selected: gender === g }}
      style={[styles.genderBtn, { borderColor: gender === g ? colors.primary : colors.border, backgroundColor: gender === g ? colors.accent : 'transparent' }]}
    >
      <Text style={{ color: gender === g ? colors.text : colors.textSecondary, fontWeight: gender === g ? '600' : '400' }}>{g}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <View style={styles.top}>
            <View style={[styles.mark, { borderColor: colors.primary }]}>
              <Ionicons name="musical-notes-outline" size={30} color={colors.primary} />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>Personalised{"\n"}Music Intervention</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 14, marginTop: 10, textAlign: 'center' }}>
              Calm, guided by how you feel.
            </Text>
          </View>

          <Eyebrow style={{ marginBottom: space.l }}>{isRegistering ? 'Create account' : 'Welcome back'}</Eyebrow>

          {field('Email', { value: email, onChangeText: setEmail, placeholder: 'you@example.com', autoCapitalize: 'none', autoCorrect: false, keyboardType: 'email-address' })}

          {isRegistering && (
            <View>
              {field('Full name', { value: name, onChangeText: setName, placeholder: 'Your name' })}
              {field('Phone', { value: phone, onChangeText: setPhone, placeholder: '+91 98765 43210', keyboardType: 'phone-pad' })}
              {field('Date of birth', { value: dateOfBirth, onChangeText: setDateOfBirth, placeholder: 'YYYY-MM-DD' })}
              <View style={styles.row}>
                <View style={{ flex: 1, marginRight: space.l }}>{field('Height (cm)', { value: height, onChangeText: setHeight, keyboardType: 'number-pad' })}</View>
                <View style={{ flex: 1 }}>{field('Weight (kg)', { value: weight, onChangeText: setWeight, keyboardType: 'number-pad' })}</View>
              </View>
              <View style={styles.row}>
                <View style={{ flex: 1, marginRight: space.l }}>
                  <Eyebrow style={{ color: colors.textSecondary, marginBottom: 8 }}>Age</Eyebrow>
                  <Text style={{ color: colors.text, fontSize: 18, paddingVertical: 10 }}>{age || '—'}</Text>
                </View>
                <View style={{ flex: 2 }}>
                  <Eyebrow style={{ color: colors.textSecondary, marginBottom: 8 }}>Gender</Eyebrow>
                  <View style={styles.row}>{['Male', 'Female'].map(genderBtn)}</View>
                </View>
              </View>
            </View>
          )}

          <PrimaryButton title={isRegistering ? 'Create account' : 'Sign in'} onPress={handleMainAction} loading={loading} style={{ marginTop: space.l }} />

          <View style={styles.dividerRow}>
            <View style={{ flex: 1 }}><Hairline /></View>
            <Text style={[type.caption, { color: colors.textSecondary, marginHorizontal: space.m }]}>Quick access</Text>
            <View style={{ flex: 1 }}><Hairline /></View>
          </View>

          <View style={styles.quickGrid}>
            {PREDEFINED_USERS.map((user) => (
              <TouchableOpacity
                key={user.email}
                style={[styles.chip, { borderColor: colors.border }]}
                onPress={() => handleQuickSelect(user)}
                disabled={loading}
                accessibilityRole="button"
                accessibilityLabel={`Sign in as ${user.name}`}
              >
                <Text style={{ color: colors.text, fontSize: 14, fontWeight: '500' }}>{user.name.split(' ')[0]}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity onPress={() => setIsRegistering(!isRegistering)} style={styles.switchBtn}>
            <Text style={{ color: colors.primary, fontSize: 14, fontWeight: '500' }}>
              {isRegistering ? 'Already have an account? Sign in' : 'New patient? Create an account'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 32, paddingVertical: 40, flexGrow: 1, justifyContent: 'center' },
  top: { alignItems: 'center', marginBottom: 44 },
  mark: { width: 68, height: 68, borderRadius: 34, borderWidth: 1, justifyContent: 'center', alignItems: 'center', marginBottom: 22 },
  title: { fontSize: 36, fontWeight: '600', textAlign: 'center', lineHeight: 40 },
  input: { fontSize: 17, paddingVertical: 10, borderBottomWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'flex-end' },
  genderBtn: { flex: 1, paddingVertical: 11, alignItems: 'center', borderWidth: 1, marginRight: -1 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 30 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  chip: { paddingHorizontal: 18, paddingVertical: 10, borderWidth: 1, borderRadius: 999, margin: 4 },
  switchBtn: { marginTop: 32, alignItems: 'center' },
});
