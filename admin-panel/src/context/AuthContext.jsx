import React, { createContext, useState } from "react";
import api from "../api/axiosInstance";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(() => {
    try {
      const saved = localStorage.getItem("admin");
      if (!saved || saved === "undefined" || saved === "null") return null;
      return JSON.parse(saved);
    } catch {
      return null;
    }
  });

  const login = async (email, password) => {
    try {
      const res = await api.post("/api/auth/login", { email, password });

      localStorage.setItem("adminToken", res.data.token);
      localStorage.setItem("admin", JSON.stringify(res.data.user));
      console.log("Login successful:", res.data.token);

      // We still use 'admin' state variable name for now to avoid refactoring entire app, 
      // but it now holds { ..., role: 'admin' | 'supervisor', units: [...] }
      setAdmin(res.data.user);
      return { success: true };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || "Login failed",
      };
    }
  };

  const logout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("admin");
    setAdmin(null);
  };

  return (
    <AuthContext.Provider value={{ admin, login, logout, user: admin }}>
      {children}
    </AuthContext.Provider>
  );
};


export default AuthContext;