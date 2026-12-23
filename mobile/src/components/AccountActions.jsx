import { Alert, Button, Linking, View } from "react-native";
import api from "../services/api";

const terms = process.env.EXPO_PUBLIC_TERMS_URL;
const privacy = process.env.EXPO_PUBLIC_PRIVACY_URL;
const deletion = process.env.EXPO_PUBLIC_DELETION_URL;

function open(url) {
  Linking.openURL(url).catch(() => Alert.alert("Unable to open page", url));
}

async function requestDeletion() {
  try {
    await api.post("/users/deletion-request");
    Alert.alert("Request received", "Your account remains active until the TrustLink team processes your request.");
  } catch {
    Alert.alert("Request could not be confirmed", "Retry or use the account deletion page.");
  }
}

export default function AccountActions({ signedIn = true }) {
  return (
    <View style={{ marginVertical: 14, gap: 10 }}>
      {terms && <Button title="Terms and community rules" onPress={() => open(terms)} />}
      {privacy && <Button title="Privacy policy" onPress={() => open(privacy)} />}
      {deletion && <Button title="Account deletion page" onPress={() => open(deletion)} />}
      {signedIn && (
        <Button title="Request account deletion" color="#AE2231" onPress={() =>
          Alert.alert("Delete your account?", "Request permanent removal of your account and associated data. This is processed manually.", [
            { text: "Cancel", style: "cancel" },
            { text: "Send request", style: "destructive", onPress: requestDeletion },
          ])
        } />
      )}
    </View>
  );
}
