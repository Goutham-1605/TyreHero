"use client";

import { createContext, useContext, useState, useEffect } from "react";
import Cookies from "js-cookie";
import api from "@/lib/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = Cookies.get("accessToken");
    if (token) {
      fetchMe();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchMe = async () => {
    try {
      const res = await api.get("/api/auth/me");
      setUser(res.data);
    } catch {
      Cookies.remove("accessToken");
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const res = await api.post("/api/auth/login", { email, password });
    Cookies.set("accessToken", res.data.accessToken, { expires: 1 });
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (name, email, phone, password, role) => {
    const res = await api.post("/api/auth/register", { name, email, phone, password, role });
    Cookies.set("accessToken", res.data.accessToken, { expires: 1 });
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = () => {
    Cookies.remove("accessToken");
    setUser(null);
    window.location.href = "/login";
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
};