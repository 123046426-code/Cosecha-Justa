import { Redirect, Stack } from 'expo-router';
import { colors } from '@/theme';
import { useApp } from '@/store/AppStore';

export default function AuthLayout() {
  const { user } = useApp();
  if (user) return <Redirect href="/" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />;
}
