
import React, { createContext, useContext, useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";

// Toggle this to enable/disable authentication
const AUTH_ENABLED = import.meta.env.VITE_AUTH_ENABLED === "true" || false;

interface User {
  id: number;
  username: string;
  email: string;
  initials: string;
  createdAt: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
  authEnabled: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

// Default demo user for when auth is disabled
const DEMO_USER: User = {
  id: 1,
  username: "demo",
  email: "demo@example.com",
  initials: "DU",
  createdAt: new Date().toISOString(),
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(AUTH_ENABLED ? localStorage.getItem("token") : "demo-token");
  const [user, setUser] = useState<User | null>(AUTH_ENABLED ? null : DEMO_USER);

  // Verify token and get user data (only when auth is enabled)
  const { data: userData, isLoading, error } = useQuery({
    queryKey: ["/api/auth/me"],
    queryFn: async () => {
      if (!token) return null;
      
      const response = await fetch("/api/auth/me", {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Invalid token");
      }

      return response.json();
    },
    enabled: AUTH_ENABLED && !!token,
    retry: false,
  });

  useEffect(() => {
    if (AUTH_ENABLED) {
      if (userData) {
        setUser(userData);
      } else if (error) {
        // Token is invalid, clear it
        logout();
      }
    }
  }, [userData, error]);

  const login = (newToken: string, newUser: User) => {
    if (AUTH_ENABLED) {
      localStorage.setItem("token", newToken);
      localStorage.setItem("user", JSON.stringify(newUser));
    }
    setToken(newToken);
    setUser(newUser);
  };

  const logout = () => {
    if (AUTH_ENABLED) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }
    setToken(null);
    setUser(AUTH_ENABLED ? null : DEMO_USER);
  };

  const value: AuthContextType = {
    user,
    token,
    login,
    logout,
    isAuthenticated: AUTH_ENABLED ? (!!user && !!token) : true,
    isLoading: AUTH_ENABLED ? isLoading : false,
    authEnabled: AUTH_ENABLED,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Higher-order component to protect routes
export const withAuth = <P extends object>(Component: React.ComponentType<P>) => {
  return (props: P) => {
    const { isAuthenticated, isLoading, authEnabled } = useAuth();

    // If auth is disabled, always render the component
    if (!authEnabled) {
      return <Component {...props} />;
    }

    if (isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-racing-blue mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading...</p>
          </div>
        </div>
      );
    }

    if (!isAuthenticated) {
      window.location.href = "/auth";
      return null;
    }

    return <Component {...props} />;
  };
};
