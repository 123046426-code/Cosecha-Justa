import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';

import { ToastProvider } from '@/components';
import { AppProvider } from '@/store/AppStore';
import { colors, fontAssets } from '@/theme';

// El splash permanece hasta que las fuentes y los datos locales estén listos.
SplashScreen.preventAutoHideAsync();

function Ready() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  if (!fontsLoaded && !fontError) return null;
  return (
    <AppProvider>
      <ToastProvider>
        <Ready />
      </ToastProvider>
    </AppProvider>
  );
}
