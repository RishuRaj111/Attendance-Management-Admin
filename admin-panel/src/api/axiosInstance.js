import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000", // Change if backend is hosted
});

// Attach token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("adminToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 🔥 THIS IS THE KEY FIX
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // JWT expired or invalid
      localStorage.removeItem("adminToken");
      localStorage.removeItem("admin");

      // hard redirect to login
      window.location.href = "/";
    }
    return Promise.reject(error);
  }
);

export default api;
