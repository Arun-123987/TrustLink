import { Alert, Pressable, Text } from "react-native";
import api from "../services/api";

export default function SafetyActions({ kind, contentId, onBlock }) {
  async function submit(action) {
    try {
      await api.post("/users/safety", { kind, contentId, action });
      if (action === "block") {
        onBlock();
        Alert.alert("User blocked", "Future bookings are blocked. Existing bookings remain on record.");
      } else {
        Alert.alert("Report submitted for review");
      }
    } catch (error) {
      Alert.alert(error.response?.data?.message || "Unable to save. Try again.");
    }
  }
  return (
    <Pressable accessibilityRole="button" style={{ paddingVertical: 12 }}
      onPress={() => Alert.alert("Report or block", "Report this content and its author, or block the author. Blocking does not cancel active bookings.", [
        { text: "Cancel", style: "cancel" },
        { text: "Report", onPress: () => submit("report") },
        { text: "Block user", onPress: () => submit("block"), style: "destructive" },
      ])}>
      <Text style={{ color: "#953030" }}>Report or block</Text>
    </Pressable>
  );
}
