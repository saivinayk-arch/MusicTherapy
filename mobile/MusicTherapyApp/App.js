import React from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { View, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { CormorantGaramond_400Regular, CormorantGaramond_600SemiBold } from '@expo-google-fonts/cormorant-garamond';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthContext, AuthProvider } from './AuthContext';
import { ThemeProvider, useTheme } from './ThemeContext';
import { PlayerProvider } from './components/Player';
import MusicLibraryScreen from './screens/MusicLibraryScreen';
import LoginScreen from './screens/LoginScreen';

import HomeScreen from './screens/HomeScreen';
import VitalSignsScreen from './screens/VitalSignsScreen';
import TherapySessionScreen from './screens/TherapySessionScreen';

import HistoryScreen from './screens/HistoryScreen';
import ProfileScreen from './screens/ProfileScreen';
import SpecialistsScreen from './screens/SpecialistsScreen';
import SettingsScreen from './screens/SettingsScreen';
import WeeklyReportScreen from './screens/WeeklyReportScreen';
import ECGMonitorScreen from './screens/ECGMonitorScreen';

const Stack = createStackNavigator();

// Quiet chrome: ivory headers, serif titles, no shadow lines
const headerOptions = (colors) => ({
  headerStyle: { backgroundColor: colors.background, elevation: 0, shadowOpacity: 0, borderBottomWidth: 0 },
  headerTintColor: colors.text,
  headerTitleStyle: { fontFamily: 'CormorantGaramond_600SemiBold', fontSize: 22 },
  headerBackTitleVisible: false,
});
const Tab = createBottomTabNavigator();

function HomeStack() {
  const { colors } = useTheme();
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, ...headerOptions(colors) }}>
      <Stack.Screen name="HomeMain" component={HomeScreen} />
      <Stack.Screen
        name="VitalSigns"
        component={VitalSignsScreen}
        options={{ headerShown: true, title: 'Enter Vital Signs' }}
      />
      <Stack.Screen
        name="ECGMonitor"
        component={ECGMonitorScreen}
        options={{ headerShown: true, title: 'Live ECG' }}
      />
      <Stack.Screen
        name="TherapySession"
        component={TherapySessionScreen}
        options={{ headerShown: true, title: 'Therapy Session' }}
      />
      <Stack.Screen
        name="Specialists"
        component={SpecialistsScreen}
        options={{ headerShown: true, title: 'Medical Directory' }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ headerShown: true, title: 'Settings' }}
      />
      <Stack.Screen
        name="WeeklyReport"
        component={WeeklyReportScreen}
        options={{ headerShown: true, title: 'Weekly Progress' }}
      />
    </Stack.Navigator>
  );
}

function MainTabs() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets(); // keeps labels clear of the Android gesture bar / iPhone home indicator

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName = 'ellipse';

          if (route.name === 'Home') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Music') {
            iconName = focused ? 'musical-notes' : 'musical-notes-outline';
          } else if (route.name === 'History') {
            iconName = focused ? 'time' : 'time-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: { paddingBottom: Math.max(insets.bottom, 6), paddingTop: 6, height: 56 + Math.max(insets.bottom, 6), backgroundColor: colors.background, borderTopWidth: 1, borderTopColor: colors.border, elevation: 0, shadowOpacity: 0 },
        tabBarLabelStyle: { fontSize: 10, fontFamily: 'Inter_500Medium', letterSpacing: 0.8 },
        ...headerOptions(colors),
        headerShown: true,
      })}
    >
      <Tab.Screen name="Home" component={HomeStack} options={{ headerShown: false }} />
      <Tab.Screen name="Music" component={MusicLibraryScreen} options={{ title: 'Music Library' }} />
      <Tab.Screen name="History" component={HistoryScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { patientId, restoring } = React.useContext(AuthContext);
  const { dark, colors } = useTheme();

  const [fontsLoaded] = useFonts({ CormorantGaramond_400Regular, CormorantGaramond_600SemiBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold });

  if (restoring || !fontsLoaded) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // Make headers, tab bar and screen backgrounds follow the app's light/dark setting
  const base = dark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.text,
      border: colors.border,
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      {patientId ? (
        <MainTabs />
      ) : (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Login" component={LoginScreen} />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <PlayerProvider>
            <RootNavigator />
          </PlayerProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
