import { Redirect } from 'expo-router';
import { useApp } from '@/store/AppStore';

/** Punto de entrada: según la sesión guardada, envía a bienvenida o al inicio del perfil. */
export default function Index() {
  const { user } = useApp();
  if (!user) return <Redirect href="/welcome" />;
  return <Redirect href={user.role === 'producer' ? '/dashboard' : '/home'} />;
}
