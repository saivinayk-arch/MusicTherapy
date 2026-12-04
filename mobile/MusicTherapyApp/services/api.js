import axios from "axios";
import Constants from "expo-constants";

// The API runs on the same Mac that serves the Expo bundle, so reuse that machine's address
// automatically (works on a physical phone, simulator and emulator, and survives Wi-Fi/IP changes).
// To override: EXPO_PUBLIC_API_URL=http://<ip>:8080/api npx expo start
const devHost = Constants.expoConfig?.hostUri?.split(":")[0];
export const API_HOST = devHost || "localhost";
const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || `http://${API_HOST}:8080/api`;

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

export const getPatient = async (patientId) => {
  try {
    const response = await api.get(`/patients/${encodeURIComponent(patientId)}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching patient:", error);
    throw error;
  }
};

export const getAllPatients = async () => {
  try {
    const response = await api.get("/patients");
    return response.data;
  } catch (error) {
    console.error("Error fetching patients:", error);
    throw error;
  }
};

export const registerPatient = async (patientData) => {
  try {
    const response = await api.post("/patients/register", patientData);
    return response.data;
  } catch (error) {
    console.error("Error registering patient:", error);
    throw error;
  }
};

export const savePhysiologicalData = async (data) => {
  try {
    const response = await api.post("/patients/physiological-data", data);
    return response.data;
  } catch (error) {
    console.error("Error saving physiological data:", error);
    throw error;
  }
};

export const startTherapySession = async (patientId) => {
  try {
    const response = await api.post("/therapy/start", null, {
      params: { patient_id: patientId },
    });
    return response.data;
  } catch (error) {
    console.error("Error starting therapy session:", error);
    throw error;
  }
};

export const searchMusic = async (query, limit = 10) => {
  try {
    const response = await api.get("/music/search", {
      params: { query, limit },
    });
    return response.data;
  } catch (error) {
    console.error("Error searching music:", error);
    throw error;
  }
};

export const getPatientSessions = async (patientId) => {
  try {
    const response = await api.get(
      `/therapy/sessions/patient/${encodeURIComponent(patientId)}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching patient sessions:", error);
    throw error;
  }
};

export const endTherapySession = async (sessionId, duration, footMassage, extra = {}) => {
  try {
    const response = await api.post("/therapy/end", {
      session_id: sessionId,
      duration_minutes: duration,
      foot_massage_completed: footMassage,
      ...extra, // rating, final_anxiety, patient_feedback
    });
    return response.data;
  } catch (error) {
    console.error("Error ending session:", error);
    throw error;
  }
};

export const loginPatient = async (email) => {
  // Callers inspect error.response (404 = unknown email), so no logging/wrapping here
  const response = await api.post("/patients/login", { email });
  return response.data;
};

export const updatePatient = async (patientId, updateData) => {
  try {
    const response = await api.put(
      `/patients/${encodeURIComponent(patientId)}`,
      updateData,
    );
    return response.data;
  } catch (error) {
    console.error("Error updating patient:", error);
    throw error;
  }
};

export const getSpecialists = async () => {
  try {
    const response = await api.get("/patients/specialists");
    return response.data;
  } catch (error) {
    console.error("Error fetching specialists:", error);
    throw error;
  }
};

// Best human-readable message for a failed request (server detail > network hint > fallback)
export const getErrorMessage = (error, fallback = "Something went wrong.") => {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) {
    const field = detail[0].loc?.[detail[0].loc.length - 1];
    return field ? `${field}: ${detail[0].msg}` : detail[0].msg;
  }
  if (error?.request && !error.response) {
    return "Cannot reach the server. Check your Wi-Fi and the API address in services/api.js.";
  }
  return fallback;
};

export default api;
