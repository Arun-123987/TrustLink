import axios, { create } from "axios";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";

const api = create({
  baseURL: process.env.EXPO_PUBLIC_API_URL || "https://trustlink-ppvb.onrender.com/api",
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

let isRefreshing = false;
let refreshPromise = null;

const getAccessToken = () =>
  SecureStore.getItemAsync("accessToken");

const getRefreshToken = () =>
  SecureStore.getItemAsync("refreshToken");

const saveTokens = async (accessToken, refreshToken) => {
  await SecureStore.setItemAsync("accessToken", accessToken);
  await SecureStore.setItemAsync("refreshToken", refreshToken);
};

const clearTokens = async () => {
  await SecureStore.deleteItemAsync("accessToken");
  await SecureStore.deleteItemAsync("refreshToken");
};

api.interceptors.request.use(
  async (config) => {
    const token = await getAccessToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status !== 401 ||
      originalRequest?._retry ||
      originalRequest?.url?.includes("/auth/refresh") ||
      originalRequest?.url?.includes("/auth/login")
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      if (!isRefreshing) {
        isRefreshing = true;

        refreshPromise = (async () => {
          const refreshToken = await getRefreshToken();

          if (!refreshToken) {
            throw new Error("No refresh token");
          }

          const response = await axios.post(
            `${api.defaults.baseURL}/auth/refresh`,
            { refreshToken },
            { timeout: api.defaults.timeout }
          );

          const {
            accessToken,
            refreshToken: newRefreshToken,
          } = response.data;

          if (refreshToken !== await getRefreshToken()) {
            throw new Error("Session changed");
          }
          await saveTokens(
            accessToken,
            newRefreshToken
          );

          return accessToken;
        })()
          .finally(() => {
            isRefreshing = false;
            refreshPromise = null;
          });
      }

      const newAccessToken = await refreshPromise;

      originalRequest.headers.Authorization =
        `Bearer ${newAccessToken}`;

      return api(originalRequest);
    } catch (refreshError) {
      if (refreshError.response?.status === 401 || refreshError.message === "No refresh token") {
        if (originalRequest.headers.Authorization === "Bearer " + await getAccessToken()) {
          await clearTokens();
          if (originalRequest.url !== "/auth/me") router.replace("/(auth)/login");
        }
      }

      return Promise.reject(refreshError);
    }
  }
);

export default api;