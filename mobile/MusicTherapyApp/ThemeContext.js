import React, { createContext, useState, useContext, useCallback, useMemo, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ThemeContext = createContext();

// Ivory + brass: warm paper background, deep ink text, a single muted brass accent.
const lightColors = {
  primary: '#A8803E',      // brass
  primaryDark: '#8A6830',  // deeper brass
  ink: '#1F1B16',          // primary button fill
  onInk: '#F6F2EA',        // text on ink
  background: '#F6F2EA',   // ivory
  card: '#FBF8F2',         // lighter paper
  text: '#1F1B16',
  textSecondary: '#7A7064',
  border: '#E3DCCD',       // hairlines
  error: '#9A4034',        // clay
  success: '#5E7B5A',      // sage
  accent: '#EFE6D4',       // soft brass tint
  glass: 'rgba(251, 248, 242, 0.9)',
};

// Charcoal + champagne for dark mode
const darkColors = {
  primary: '#D1B07A',
  primaryDark: '#B8965F',
  ink: '#D1B07A',
  onInk: '#141210',
  background: '#141210',
  card: '#1C1916',
  text: '#F1EBDD',
  textSecondary: '#A39A8A',
  border: '#2E2A24',
  error: '#D98578',
  success: '#9DB898',
  accent: '#2A241A',
  glass: 'rgba(28, 25, 22, 0.9)',
};

export const fonts = {
  display: 'CormorantGaramond_600SemiBold',
  displayLight: 'CormorantGaramond_400Regular',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
};

export const ThemeProvider = ({ children }) => {
  // Ivory is the signature look, so it is the default; dark mode is an explicit choice in Settings
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('themeMode').then((v) => { if (v === 'dark') setIsDarkMode(true); }).catch(() => {});
  }, []);

  const toggleTheme = useCallback(() => {
    setIsDarkMode(prev => {
      AsyncStorage.setItem('themeMode', prev ? 'light' : 'dark').catch(() => {});
      return !prev;
    });
  }, []);

  // Memoised so consumers only re-render when the theme actually changes
  const theme = useMemo(() => ({
    dark: isDarkMode,
    colors: isDarkMode ? darkColors : lightColors,
    fonts,
    radius: { s: 6, m: 10, l: 14, xl: 20 },
    // Luxury = restraint: almost no shadow, hairlines do the separating
    shadow: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: isDarkMode ? 0.25 : 0.04,
      shadowRadius: 3,
      elevation: 0,
    },
    toggleTheme,
  }), [isDarkMode, toggleTheme]);

  return (
    <ThemeContext.Provider value={theme}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
