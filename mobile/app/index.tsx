import { useEffect } from "react";
import {
  ActivityIndicator, Button, Text,
  View,
} from "react-native";
import { router } from "expo-router";

import { useAuth } from "@/src/context/AuthContext";

export default function Index() {
  const {
    user,
    accessToken,
    loading, restoreFailed, restoreSession,
  } = useAuth();

  useEffect(() => {
    if (loading || restoreFailed) return;

    if (!accessToken) {
      router.replace("/(auth)/login");
      return;
    }

    if (user?.role === "admin") {
      router.replace("/admin" as any);
      return;
    }

    if (user?.role === "worker") {
      router.replace(
        "/(worker)/(tabs)/dashboard"
      );
      return;
    }

    if (user?.role === "customer") {
      router.replace(
        "/(customer)/(tabs)/home"
      );
      return;
    }

    router.replace("/role-select");
  }, [
    loading, restoreFailed,
    accessToken,
    user?.role,
  ]);

  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      {restoreFailed ? <>
        <Text>Could not reach TrustLink. Check your connection.</Text>
        <Button title="Retry" onPress={restoreSession} />
        <Button title="Sign in again" onPress={() => router.replace("/(auth)/login")} />
      </> : <ActivityIndicator size="large" />}
    </View>
  );
}