import auth from "@react-native-firebase/auth";
import { router } from "expo-router";
import { useAuth } from "../context/AuthContext";
import { clearTokens } from "./secureStorage";
import { useWorkerRegistration } from "../context/WorkerRegistrationContext";

export function useLogout() {
  const { setAccessToken, setRefreshToken, setUser, setConfirmation } = useAuth();
  const { resetWorkerData } = useWorkerRegistration();
  return async () => {
    await clearTokens();
    await auth().signOut().catch(() => {});
    setAccessToken(null);
    setRefreshToken(null);
    setUser({});
    setConfirmation(null);
    resetWorkerData();
    if (router.canDismiss()) router.dismissAll();
    router.replace("/(auth)/login");
  };
}
