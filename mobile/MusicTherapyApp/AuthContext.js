import React, { createContext, useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const AuthContext = createContext({ patientId: null, setPatientId: () => {}, restoring: true });

const KEY = 'patientId';

export const AuthProvider = ({ children }) => {
  const [patientId, setPatientIdState] = useState(null);
  const [restoring, setRestoring] = useState(true);

  // Restore the previous login on app start
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(KEY);
        if (saved) setPatientIdState(saved);
      } catch (e) {
        // storage unavailable: just start logged out
      } finally {
        setRestoring(false);
      }
    })();
  }, []);

  const setPatientId = useCallback((id) => {
    setPatientIdState(id);
    (id ? AsyncStorage.setItem(KEY, id) : AsyncStorage.removeItem(KEY)).catch(() => {});
  }, []);

  const value = useMemo(() => ({ patientId, setPatientId, restoring }), [patientId, setPatientId, restoring]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
