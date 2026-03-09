"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:4000";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize auth state from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem("authToken");
    const storedUser = localStorage.getItem("authUser");
    
    if (storedToken) {
      setToken(storedToken);
    }
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error("Failed to parse stored user:", e);
      }
    }
    setIsLoading(false);
  }, []);

  const login = useCallback((newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem("authToken", newToken);
    localStorage.setItem("authUser", JSON.stringify(newUser));
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("authToken");
    localStorage.removeItem("authUser");
    localStorage.removeItem("scrapeJobId");
    localStorage.removeItem("brandUrl");
  }, []);

  // Helper function to get auth headers for API requests
  const getAuthHeaders = useCallback(() => {
    if (!token) return {};
    return {
      Authorization: `Bearer ${token}`
    };
  }, [token]);

  // Helper function to make authenticated API requests
  const authFetch = useCallback(async (url, options = {}) => {
    const headers = {
      ...options.headers,
      ...getAuthHeaders()
    };
    
    const response = await fetch(url, {
      ...options,
      headers
    });
    
    // If unauthorized, logout
    if (response.status === 401) {
      logout();
      throw new Error("Session expired. Please login again.");
    }
    
    return response;
  }, [getAuthHeaders, logout]);

  // Check if user has existing brand_dna data
  const checkUserStatus = useCallback(async () => {
    if (!token) return null;
    
    try {
      const response = await authFetch(`${API_BASE}/api/v1/onboarding/user-status`);
      if (!response.ok) {
        throw new Error("Failed to check user status");
      }
      return await response.json();
    } catch (error) {
      console.error("Error checking user status:", error);
      return null;
    }
  }, [token, authFetch]);

  const value = {
    token,
    user,
    isAuthenticated: !!token,
    isLoading,
    login,
    logout,
    getAuthHeaders,
    authFetch,
    checkUserStatus
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export default AuthContext;
