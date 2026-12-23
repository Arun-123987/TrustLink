import AccountActions from "@/src/components/AccountActions";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useLogout } from "@/src/utils/logout";

export default function CustomerProfile() {
  const logout = useLogout();
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Customer Profile</Text>

      <AccountActions />
      <TouchableOpacity
        style={[styles.button, styles.logout]}
        onPress={logout}
      >
        <Text style={{ color: "#fff", fontWeight: "bold" }}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 20 },
  button: {
    padding: 16,
    backgroundColor: "#eee",
    borderRadius: 10,
    marginBottom: 15,
  },
  logout: {
    backgroundColor: "#dc3545",
  },
});