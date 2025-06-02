import React, { createContext, useContext, useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";

// Auto-detect environment: use auth in production, bypass in development
const IS_PRODUCTION = window.location.hostname.includes('.replit.app') || 
                     window.location.hostname.includes('.repl.co') ||
                     import.meta.env.PROD;
const AUTH_ENABLED = IS_PRODUCTION;

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  profileImageUrl: string;
  username?: string;
  initials?: string;
  createdAt?: Date;
}

interface AuthContextType {
  user: User | null;
  login: () => void;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
  authEnabled: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

// Default demo user for when auth is disabled
const DEMO_USER: User = {
  id: "1",
  email: "demo@example.com",
  firstName: "Demo",
  lastName: "User",
  profileImageUrl: "https://via.placeholder.com/40",
  username: "DemoUser",
  initials: "DU",
  createdAt: new Date(),
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(AUTH_ENABLED ? null : DEMO_USER);

  // Verify auth and get user data (only when auth is enabled)
  const { data: userData, isLoading, error } = useQuery({
    queryKey: ["/api/auth/user"],
    queryFn: async () => {
      const response = await fetch("/api/auth/user", {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error("Not authenticated");
      }

      return response.json();
    },
    enabled: AUTH_ENABLED,
    retry: false,
  });

  useEffect(() => {
    if (AUTH_ENABLED && userData) {
      setUser(userData);
    }
  }, [userData]);

  const login = () => {
    if (AUTH_ENABLED) {
      window.location.href = "/api/login";
    }
  };

  const logout = () => {
    if (AUTH_ENABLED) {
      window.location.href = "/api/logout";
    }
  };

  const value: AuthContextType = {
    user,
    login,
    logout,
    isAuthenticated: AUTH_ENABLED ? !!user : true,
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
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">Authentication Required</h1>
            <p className="text-gray-600 mb-6">Please log in to access this application.</p>
            <button
              onClick={() => window.location.href = "/api/login"}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Log In
            </button>
          </div>
        </div>
      );
    }

    return <Component {...props} />;
  };
};