
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import { useQueryClient } from "@tanstack/react-query";

import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
  updateUserProfile,
} from "../../../services/api/authService";

import { getAccessToken } from "../../../services/api/apiClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();

  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = useCallback(() => {
    logoutUser();
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  const refreshUser = useCallback(async () => {
    if (!getAccessToken()) {
      setUser(null);
      setIsLoading(false);
      queryClient.clear();
      return null;
    }

    try {
      const data = await getCurrentUser();
      const authenticatedUser = data.user ?? data;

      setUser(authenticatedUser);
      return authenticatedUser;
    } catch (error) {
      clearSession();
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [clearSession, queryClient]);

  useEffect(() => {
    let isMounted = true;

    async function initializeAuth() {
      if (!getAccessToken()) {
        if (isMounted) {
          setIsLoading(false);
        }
        return;
      }

      try {
        const data = await getCurrentUser();

        if (isMounted) {
          setUser(data.user ?? data);
        }
      } catch {
        logoutUser();
        queryClient.clear();

        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    initializeAuth();

    const handleUnauthorized = () => {
      if (isMounted) {
        logoutUser();
        queryClient.clear();
        setUser(null);
        setIsLoading(false);
      }
    };

    window.addEventListener(
      "documind:unauthorized",
      handleUnauthorized
    );

    return () => {
      isMounted = false;

      window.removeEventListener(
        "documind:unauthorized",
        handleUnauthorized
      );
    };
  }, [queryClient]);

  const login = async (credentials) => {
    queryClient.clear();
    setUser(null);

    const data = await loginUser(credentials);
    const authenticatedUser = data.user;

    setUser(authenticatedUser);

    return authenticatedUser;
  };

  const register = async (details) => {
    return registerUser(details);
  };

  const updateProfile = async (details) => {
    const data = await updateUserProfile(details);
    const updatedUser = data.user;

    setUser(updatedUser);

    return updatedUser;
  };

  const logout = () => {
    clearSession();
  };

  const value = {
    user,
    isLoading,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
    refreshUser,
    updateProfile,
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
    throw new Error("useAuth must be used within an AuthProvider.");
  }

  return context;
}
