// Import Axios for making HTTP requests to our Express backend
import axios from "axios";

/**
 * Reusable Axios instance configured with the backend API base URL.
 * Uses VITE_API_URL from client/.env if set, otherwise defaults to '/api'
 * (which Vite proxies to http://localhost:5000 during development).
 */
const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV ? "/api" : "https://perz-compiler.onrender.com/api"),
});

/**
 * Request Interceptor:
 * Runs before every outgoing API request.
 * Automatically attaches the JWT token from localStorage to the Authorization header.
 */
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("perz_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
