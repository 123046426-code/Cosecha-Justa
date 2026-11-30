import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * SESIÓN GUARDADA EN EL TELÉFONO (consumidores y productores).
 *
 * Se guarda el token JWT y su fecha de vencimiento. Al abrir la app se restaura sola, sin pedir
 * correo y contraseña otra vez, y se renueva (POST /auth/refresh) antes de vencer, así que quien usa
 * la app con regularidad no vuelve a iniciar sesión hasta que pulsa "Cerrar sesión".
 * La contraseña NUNCA se guarda en el teléfono.
 *
 * En Android/iOS usa SecureStore (almacenamiento cifrado del sistema, incluido en Expo Go).
 * En navegador (sin SecureStore) usa AsyncStorage.
 */
const TOKEN_KEY = 'cosecha-justa.token';
const EXPIRES_KEY = 'cosecha-justa.token-expires';
const useSecure = Platform.OS === 'android' || Platform.OS === 'ios';
const secureOptions: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK };

export interface StoredSession {
  token: string;
  /** Fecha de vencimiento (ISO) o null si se desconoce (sesión guardada por una versión anterior). */
  expiresAt: string | null;
}

async function read(key: string): Promise<string | null> {
  return useSecure ? SecureStore.getItemAsync(key, secureOptions) : AsyncStorage.getItem(key);
}
async function write(key: string, value: string): Promise<void> {
  if (useSecure) await SecureStore.setItemAsync(key, value, secureOptions);
  else await AsyncStorage.setItem(key, value);
}
async function remove(key: string): Promise<void> {
  if (useSecure) await SecureStore.deleteItemAsync(key, secureOptions);
  else await AsyncStorage.removeItem(key);
}

export async function loadSession(): Promise<StoredSession | null> {
  try {
    const token = await read(TOKEN_KEY);
    if (!token) return null;
    return { token, expiresAt: (await read(EXPIRES_KEY)) || null };
  } catch {
    return null;
  }
}

export async function saveSession(token: string, expiresAt: string): Promise<void> {
  try {
    await write(TOKEN_KEY, token);
    await write(EXPIRES_KEY, expiresAt);
  } catch (e) {
    console.warn('No se pudo guardar la sesión', e);
  }
}

export async function clearToken(): Promise<void> {
  try {
    await remove(TOKEN_KEY);
    await remove(EXPIRES_KEY);
  } catch {
    /* sin acción */
  }
}
