import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, TouchableOpacity, View, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Text from './Text';
import { useTheme } from '../ThemeContext';

// Spacing / type scale shared by all screens
export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 };
export const type = {
  display: { fontSize: 38, fontWeight: '600', letterSpacing: -0.3 },
  title: { fontSize: 24, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 23 },
  // small spaced capitals used for labels / eyebrows
  caption: { fontSize: 11, fontWeight: '500', letterSpacing: 1.6, textTransform: 'uppercase' },
};

// Anxiety level -> muted colour/label (sage / brass / clay), used by badges everywhere
export const anxietyStyle = (level) => {
  switch (level) {
    case 'HIGH': return { bg: '#F3DDD8', fg: '#9A4034', label: 'High' };
    case 'MEDIUM': return { bg: '#F1E5CC', fg: '#8A6830', label: 'Medium' };
    default: return { bg: '#E3EAD9', fg: '#4F6B4B', label: 'Low' };
  }
};

export function Badge({ level }) {
  const s = anxietyStyle(level);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: s.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: s.fg, marginRight: 6 }} />
      <Text style={{ color: s.fg, fontSize: 11, fontWeight: '600', letterSpacing: 0.8, textTransform: 'uppercase' }}>{s.label}</Text>
    </View>
  );
}

// Hairline-bordered surface (no heavy shadow)
export function Card({ children, style }) {
  const { colors } = useTheme();
  return (
    <View style={[{ backgroundColor: colors.card, borderRadius: 14, padding: space.l, borderWidth: 1, borderColor: colors.border }, style]}>
      {children}
    </View>
  );
}

// Small spaced-caps heading used above sections
export function Eyebrow({ children, style }) {
  const { colors } = useTheme();
  return <Text style={[type.caption, { color: colors.primary }, style]}>{children}</Text>;
}

export function Hairline({ style }) {
  const { colors } = useTheme();
  return <View style={[{ height: 1, backgroundColor: colors.border }, style]} />;
}

// Solid ink pill (champagne in dark mode). `variant="outline"` for secondary actions.
export function PrimaryButton({ title, onPress, loading, icon, style, disabled, variant = 'solid' }) {
  const { colors } = useTheme();
  const solid = variant === 'solid';
  const fg = solid ? colors.onInk : colors.text;
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      disabled={loading || disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={[{
        height: 52, borderRadius: 26, flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
        backgroundColor: solid ? colors.ink : 'transparent', borderWidth: solid ? 0 : 1, borderColor: colors.text,
        opacity: disabled ? 0.45 : 1,
      }, style]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={fg} style={{ marginRight: 8 }} /> : null}
          <Text style={{ color: fg, fontSize: 15, fontWeight: '500', letterSpacing: 0.6 }}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

export function EmptyState({ icon, title, message, actionLabel, onAction }) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', padding: space.xxl }}>
      <View style={{ width: 84, height: 84, borderRadius: 42, borderWidth: 1, borderColor: colors.primary, justifyContent: 'center', alignItems: 'center', marginBottom: space.xl }}>
        <Ionicons name={icon} size={32} color={colors.primary} />
      </View>
      <Text style={[type.title, { color: colors.text, marginBottom: 6, textAlign: 'center' }]}>{title}</Text>
      {message ? <Text style={[type.body, { color: colors.textSecondary, textAlign: 'center' }]}>{message}</Text> : null}
      {actionLabel ? <PrimaryButton title={actionLabel} onPress={onAction} style={{ marginTop: space.xl, alignSelf: 'stretch' }} /> : null}
    </View>
  );
}

// Fine brass ring that expands and contracts (4s in / 4s out) to guide slow breathing
export function BreathingOrb({ size = 140, showLabel = true, light = false }) {
  const { colors } = useTheme();
  const scale = useRef(new Animated.Value(0.72)).current;
  const [phase, setPhase] = useState('Breathe in');

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1, duration: 4000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(scale, { toValue: 0.72, duration: 4000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    loop.start();
    const timer = setInterval(() => setPhase((p) => (p === 'Breathe in' ? 'Breathe out' : 'Breathe in')), 4000);
    return () => { loop.stop(); clearInterval(timer); };
  }, [scale]);

  const tone = light ? '#F6F2EA' : colors.primary;
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', width: size, height: size }} accessible accessibilityLabel={phase}>
      <Animated.View style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderColor: tone, transform: [{ scale }] }} />
      <Animated.View style={{ width: size * 0.62, height: size * 0.62, borderRadius: size * 0.31, backgroundColor: tone, opacity: 0.16, transform: [{ scale }] }} />
      {showLabel ? (
        <Text style={{ position: 'absolute', color: tone, fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', fontWeight: '500' }}>{phase}</Text>
      ) : null}
    </View>
  );
}

export const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};
