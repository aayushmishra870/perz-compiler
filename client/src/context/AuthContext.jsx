import { createContext, useContext, useState, useEffect } from "react";
import api from "../services/api";

// Create a React Context to share auth state across the entire app
const AuthContext = createContext(null);

/**
 * AuthProvider Component
 * Wraps the entire app. Provides: user, loading, login, register, logout.
 *
 * We use Context API instead of Redux because:
 * - Our state is simple: just one user object + a few functions.
 * - Context is built into React — no extra libraries needed.
 * - Easier to understand and explain in a viva.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);    // Current logged-in user object
  const [loading, setLoading] = useState(true); // True while checking stored token

  /**
   * On first app load, check if a JWT is already saved in localStorage.
   * If found, verify it with the backend before trusting it.
   */
  useEffect(() => {
    const checkToken = async () => {
      const token = localStorage.getItem("perz_token");
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await api.get("/auth/profile");
        setUser(data);
      } catch {
        // Token is expired or invalid — clear it
        localStorage.removeItem("perz_token");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    checkToken();
  }, []);

  /** Login: call backend, store JWT, set user state */
  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("perz_token", data.token);
    setUser(data);
    return data;
  };

  /** Register: call backend, store JWT, set user state */
  const register = async (name, username, email, password) => {
    const { data } = await api.post("/auth/register", { name, username, email, password });
    localStorage.setItem("perz_token", data.token);
    setUser(data);
    return data;
  };

  /** Logout: remove JWT from localStorage and clear user state */
  const logout = () => {
    localStorage.removeItem("perz_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

/** Custom hook so any component can access auth state without importing AuthContext directly */
export function useAuth() {
  return useContext(AuthContext);
}
