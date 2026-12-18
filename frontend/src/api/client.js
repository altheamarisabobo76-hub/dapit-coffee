import axios from "axios";

export const TOKEN_KEY = "dapit_token";
export const USER_KEY = "dapit_user";

const configuredApiUrl = import.meta.env.VITE_API_URL;
const apiOrigin = import.meta.env.VITE_API_ORIGIN;

// Shared so HTTP requests and WebSocket URLs always use the same backend.
export const API_BASE_URL =
  configuredApiUrl ||
  (apiOrigin ? `${apiOrigin.replace(/\/$/, "")}/api` : "http://localhost:8080/api");

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes("/auth/login")) {
      window.dispatchEvent(new CustomEvent("dapit:unauthorized"));
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  const data = error?.response?.data;
  if (typeof data === "string" && data.trim()) return data;
  if (data?.message) return data.message;
  if (data?.error) return data.error;
  if (data?.errors && typeof data.errors === "object") {
    const first = Object.values(data.errors)[0];
    if (typeof first === "string") return first;
  }
  if (error?.code === "ECONNABORTED") return "The server took too long to respond.";
  if (error?.message === "Network Error") {
    return "Cannot reach the Dapit Coffee API. Please make sure the backend is running.";
  }
  return error?.message || fallback;
}
