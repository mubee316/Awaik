import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import {
    addNotificationReceivedListener,
    addNotificationResponseListener,
    requestNotificationPermissions,
} from '@/services/notifications';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const router = useRouter();

  useEffect(() => {
    // Request notification permissions on app start
    requestNotificationPermissions();

    // Handle notification received when app is in foreground
    const receivedSubscription = addNotificationReceivedListener((notification) => {
      const alarmId = notification.request.content.data?.alarmId as string | undefined;
      if (alarmId) {
        // Auto-navigate to challenge when alarm fires while app is open
        router.push(`/alarm/challenge?alarmId=${alarmId}`);
      }
    });

    // Handle notification taps to open challenge screen
    const responseSubscription = addNotificationResponseListener((response) => {
      const alarmId = response.notification.request.content.data?.alarmId;
      if (alarmId) {
        router.push(`/alarm/challenge?alarmId=${alarmId}`);
      }
    });

    return () => {
      receivedSubscription.remove();
      responseSubscription.remove();
    };
  }, [router]);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
        <Stack.Screen
          name="alarm/[id]"
          options={{
            headerShown: false,
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="alarm/challenge"
          options={{
            headerShown: false,
            presentation: 'fullScreenModal',
            gestureEnabled: false,
          }}
        />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
