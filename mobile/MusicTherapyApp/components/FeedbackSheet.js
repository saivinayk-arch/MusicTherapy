import React, { useState } from 'react';
import { Modal, View, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import Text from './Text';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../ThemeContext';
import { PrimaryButton, anxietyStyle, space, type } from './ui';

const LEVELS = [
  { key: 'LOW', icon: 'happy-outline', text: 'Calm' },
  { key: 'MEDIUM', icon: 'remove-circle-outline', text: 'A bit tense' },
  { key: 'HIGH', icon: 'sad-outline', text: 'Still anxious' },
];

// Bottom sheet asked at the end of a session: how do you feel now + star rating + optional note
export default function FeedbackSheet({ visible, saving, onSubmit, onSkip }) {
  const { colors } = useTheme();
  const [level, setLevel] = useState(null);
  const [rating, setRating] = useState(0);
  const [note, setNote] = useState('');

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onSkip}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' }}>
        <View style={{ backgroundColor: colors.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: space.xl, paddingBottom: 36 }}>
          <Text style={[type.title, { color: colors.text, textAlign: 'center' }]}>How do you feel now?</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginVertical: space.l }}>
            {LEVELS.map((l) => {
              const active = level === l.key;
              const c = anxietyStyle(l.key);
              return (
                <TouchableOpacity key={l.key} onPress={() => setLevel(l.key)} accessibilityRole="button" accessibilityLabel={l.text} accessibilityState={{ selected: active }}
                  style={{ flex: 1, marginHorizontal: 4, paddingVertical: 14, alignItems: 'center', borderRadius: 16, borderWidth: 2, borderColor: active ? c.fg : colors.border, backgroundColor: active ? c.bg : 'transparent' }}>
                  <Ionicons name={l.icon} size={28} color={active ? c.fg : colors.textSecondary} />
                  <Text style={{ marginTop: 6, fontSize: 12, fontWeight: '600', color: active ? c.fg : colors.textSecondary }}>{l.text}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[type.caption, { color: colors.textSecondary, textAlign: 'center' }]}>RATE THIS SESSION</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'center', marginVertical: space.m }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <TouchableOpacity key={n} onPress={() => setRating(n)} accessibilityRole="button" accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`} hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}>
                <Ionicons name={n <= rating ? 'star' : 'star-outline'} size={36} color={n <= rating ? '#f59e0b' : colors.textSecondary} style={{ marginHorizontal: 3 }} />
              </TouchableOpacity>
            ))}
          </View>

          <TextInput value={note} onChangeText={setNote} placeholder="Anything to add? (optional)" placeholderTextColor={colors.textSecondary} multiline maxLength={500}
            style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 12, minHeight: 60, color: colors.text, marginBottom: space.l }} />

          <PrimaryButton title="Save session" loading={saving} onPress={() => onSubmit({ final_anxiety: level || undefined, rating: rating || undefined, patient_feedback: note.trim() || undefined })} />
          <TouchableOpacity onPress={onSkip} disabled={saving} style={{ alignItems: 'center', marginTop: space.l }}>
            <Text style={{ color: colors.textSecondary, fontWeight: '600' }}>Skip</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
