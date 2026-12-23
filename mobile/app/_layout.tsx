import { WorkerRegistrationProvider } from "@/src/context/WorkerRegistrationContext";
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from "@/src/context/AuthContext";
import 'react-native-reanimated';
import { WorkerProvider } from "@/src/context/WorkerContext";

import { useColorScheme } from '@/hooks/use-color-scheme';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <AuthProvider>
      <WorkerRegistrationProvider>
        <WorkerProvider>
          <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
          <Stack>
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            <Stack.Screen name="role-select" options={{ headerShown: false }} />
            <Stack.Screen name="worker/register" options={{ headerShown: false }} />
            <Stack.Screen name="worker/skills" options={{ title: "Skills" }} />
            <Stack.Screen name="worker/edit" options={{ title: "Edit profile" }} />
            <Stack.Screen name="(customer)" options={{ headerShown: false }} />
            <Stack.Screen name="(worker)" options={{ headerShown: false }} />
            <Stack.Screen name="booking/create" options={{ headerShown: false }} />
            <Stack.Screen name="review/[jobId]" options={{ headerShown: false }} />
            <Stack.Screen name="admin" options={{ title: "Administration" }} />
            <Stack.Screen name="admin/workers" options={{ headerShown: false }} />
          </Stack>
            <StatusBar style="auto" />
          </ThemeProvider>
        </WorkerProvider>
      </WorkerRegistrationProvider>
    </AuthProvider>
  );
}
