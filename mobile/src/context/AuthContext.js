import React, {
  createContext,
  useContext,
  useState,
  useEffect,
} from "react";

import * as SecureStore from "expo-secure-store";

import { getCurrentUser } from "@/src/services/authApi";

const AuthContext = createContext();

const EMPTY_USER = {
  id: "",
  phone: "",
  role: "",
  displayName: "",
};

export const AuthProvider = ({ children }) => {
  const [confirmation, setConfirmation] = useState(null);
  const [user, setUser] = useState(EMPTY_USER);
  const [accessToken, setAccessToken] = useState(null);
  const [refreshToken, setRefreshToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const [restoreFailed, setRestoreFailed] = useState(false);

  useEffect(() => {
    restoreSession();
  }, []);

  const restoreSession = async () => {
    setLoading(true);
    setRestoreFailed(false);
    try {
      const token = await SecureStore.getItemAsync(
        "accessToken"
      );

      const storedRefreshToken =
        await SecureStore.getItemAsync("refreshToken");

      if (!token && !storedRefreshToken) {
        return;
      }

      const data = await getCurrentUser();
      if (!data?.user) throw new Error("Missing account");
      setAccessToken(await SecureStore.getItemAsync("accessToken"));
      setRefreshToken(await SecureStore.getItemAsync("refreshToken"));
      setUser(data.user);
    } catch (error) {
      if (error.response?.status === 401) {
        await SecureStore.deleteItemAsync("accessToken");
        await SecureStore.deleteItemAsync("refreshToken");
      } else {
        setRestoreFailed(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const value = {
    confirmation,
    setConfirmation,

    user,
    setUser,

    accessToken,
    setAccessToken,

    refreshToken,
    setRefreshToken,

    loading,
    restoreFailed,
    restoreSession,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};