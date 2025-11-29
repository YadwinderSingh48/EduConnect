import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import 'react-native-reanimated';

import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';

export const unstable_settings = {
  anchor: '(tabs)',
};

function RootLayoutNav() {
  const segments = useSegments();
  const router = useRouter();
  const { isAuthenticated, isLoading, user } = useAuth();
  const colorScheme = useColorScheme();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inTabsGroup = segments[0] === '(tabs)';
    const inAdminGroup = segments[0] === '(admin)';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      // Redirect based on user role
      if (user?.role === 'admin') {
        router.replace('/(admin)');
      } else {
        router.replace('/(tabs)');
      }
    } else if (isAuthenticated) {
      // Ensure users are in the correct panel
      if (user?.role === 'admin' && inTabsGroup) {
        router.replace('/(admin)');
      } else if (user?.role !== 'admin' && inAdminGroup) {
        router.replace('/(tabs)');
      }
    }
  }, [isAuthenticated, isLoading, segments, user]);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(admin)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
        <Stack.Screen name="profile" options={{ title: 'Profile', headerShown: true }} />
        <Stack.Screen name="course/[id]" options={{ title: 'Course Details', headerShown: true }} />
        <Stack.Screen name="assignment/[id]" options={{ title: 'Assignment', headerShown: true }} />
        <Stack.Screen name="materials/[subjectId]" options={{ title: 'Study Materials', headerShown: true }} />
        <Stack.Screen name="notification/[id]" options={{ title: 'Notification', headerShown: true }} />
        <Stack.Screen name="live-class/[id]" options={{ title: 'Live Class', headerShown: true }} />
        <Stack.Screen name="change-password" options={{ title: 'Change Password', headerShown: true }} />
        <Stack.Screen name="feedback" options={{ title: 'Submit Feedback', headerShown: true }} />
        <Stack.Screen name="(admin)/create" options={{ title: 'Create Content', headerShown: true }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RootLayoutNav />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
