import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL, // ако смениш порта или домейна, оправяш тук
    withCredentials: false,
    headers: {
    Accept: "application/json",
  },
});

// Слагаме Bearer token, ако има такъв
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
