import React from 'react';
import { Text as RNText, StyleSheet } from 'react-native';

// Drop-in replacement for react-native's Text that applies the app typography:
//   large text (>= 22) -> Cormorant Garamond (serif display)
//   everything else    -> Inter, with the weight mapped to the matching Inter face
// Screens keep their existing fontSize / fontWeight styles; this maps them to the right font file.
export default function Text({ style, ...props }) {
  const flat = StyleSheet.flatten(style) || {};
  let family = flat.fontFamily;

  if (!family) {
    const size = flat.fontSize || 14;
    const raw = String(flat.fontWeight || '400');
    const weight = raw === 'bold' ? 700 : Number(raw) || 400;
    if (size >= 22) {
      family = weight >= 600 ? 'CormorantGaramond_600SemiBold' : 'CormorantGaramond_400Regular';
    } else if (weight >= 600) {
      family = 'Inter_600SemiBold';
    } else if (weight >= 500) {
      family = 'Inter_500Medium';
    } else {
      family = 'Inter_400Regular';
    }
  }

  // fontWeight must be neutral when a specific font file is used, otherwise it is synthesised twice
  return <RNText {...props} style={[style, { fontFamily: family, fontWeight: 'normal' }]} />;
}
