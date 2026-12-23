import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";
import { router } from "expo-router";

import { useAuth } from "@/src/context/AuthContext";
import { backendLogin } from "@/src/services/authApi";
import { saveTokens } from "@/src/utils/secureStorage";

export default function OTPScreen() {
  const [busy, setBusy] = useState(false);
  const [otp, setOtp] = useState("");

  const {
    confirmation, setConfirmation,
    setUser,
    setAccessToken,
    setRefreshToken,
  } = useAuth();

  const verifyOTP = async () => {
    if (busy) return;
    if (!confirmation) {
      Alert.alert("Request a new OTP");
      router.replace("/(auth)/login");
      return;
    }
    if (!/^\d{6}$/.test(otp)) return Alert.alert("Enter a six-digit OTP");
    setBusy(true);
    try {
      const credential = await confirmation.confirm(otp);
      const data = await backendLogin(await credential.user.getIdToken(true));
      await saveTokens(data.accessToken, data.refreshToken);
      setUser(data.user);
      setAccessToken(data.accessToken);
      setRefreshToken(data.refreshToken);
      setConfirmation(null);
      switch (data.user.role) {
        case "admin": router.replace("/admin"); break;
        case "worker": router.replace("/(worker)/(tabs)/dashboard"); break;
        case "customer": router.replace("/(customer)/(tabs)/home"); break;
        default: router.replace("/role-select");
      }
    } catch (error: any) {
      if (error.code === "auth/invalid-verification-code") {
        Alert.alert("Incorrect OTP", "Check the code and try again.");
      } else {
        Alert.alert("Sign-in failed", "Check your connection and request a new OTP.");
        router.replace("/(auth)/login");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Verify OTP</Text>

      <TextInput
        placeholder="Enter 6-digit OTP"
        keyboardType="number-pad"
        maxLength={6}
        value={otp}
        onChangeText={setOtp}
        style={styles.input}
      />

      <TouchableOpacity
        style={styles.button}
        disabled={busy}
        onPress={verifyOTP}
      >
        <Text style={styles.buttonText}>
          {busy ? "Signing in…" : "Verify OTP"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#fff",
  },

  title: {
    fontSize: 30,
    fontWeight: "bold",
    marginBottom: 30,
    textAlign: "center",
  },

  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    padding: 16,
    fontSize: 20,
  },

  button: {
    marginTop: 25,
    backgroundColor: "#3498DB",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
  },

  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 18,
  },
});