import AccountActions from "@/src/components/AccountActions";
import { useState } from "react";
import { router } from "expo-router";
import { sendOTP } from "@/src/services/authService";
import { useAuth } from "@/src/context/AuthContext";
import {
  ScrollView, Switch,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";

export default function LoginScreen() {
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState("");
  const { setConfirmation } = useAuth();

  const handleSendOTP = async () => {
    if (busy) return;
    if (!accepted) return Alert.alert("Accept the terms and community rules first.");
    if (!/^[6-9]\d{9}$/.test(phone)) return Alert.alert("Enter a valid Indian mobile number");
    setBusy(true);
    try {
      setConfirmation(await sendOTP(phone));
      router.push("/(auth)/otp");
    } catch {
      Alert.alert("Could not send OTP", "Check the number and connection, then try again later.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>TrustLink</Text>

      <Text style={styles.subtitle}>
        Login using your mobile number
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Enter Mobile Number"
        keyboardType="phone-pad"
        maxLength={10}
        value={phone}
        onChangeText={setPhone}
      />

      <Text style={{ marginTop: 14 }}>I accept the terms and community rules. No harassment, scams or abusive content.</Text>
      <Switch accessibilityLabel="Accept terms and community rules" value={accepted} onValueChange={setAccepted} />
      <TouchableOpacity
        style={styles.button}
        disabled={busy}
        onPress={handleSendOTP}
      >
        <Text style={styles.buttonText}>
          {busy ? "Sending…" : "Send OTP"}
        </Text>
      </TouchableOpacity>
      <AccountActions signedIn={false} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#ffffff",
  },

  title: {
    fontSize: 34,
    fontWeight: "bold",
    textAlign: "center",
  },

  subtitle: {
    marginTop: 10,
    marginBottom: 30,
    fontSize: 16,
    textAlign: "center",
    color: "#666",
  },

  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    padding: 14,
    fontSize: 18,
  },

  button: {
    marginTop: 30,
    backgroundColor: "#3498DB",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
  },

  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
});