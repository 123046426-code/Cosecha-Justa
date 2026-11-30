import AsyncStorage from '@react-native-async-storage/async-storage';
import { DB_VERSION } from '../data/seed';
import type { Db } from '../types';

/**
 * CAPA DE DATOS LOCAL (demostración).
 *
 * Hoy los datos viven en el dispositivo (AsyncStorage). Cuando exista la API (FastAPI),
 * este módulo es el que se sustituye por llamadas HTTP; el resto de la app solo habla con
 * el store (`src/store/AppStore.tsx`) y con la lógica pura de `src/domain/`.
 * La app móvil NUNCA se conecta directamente a PostgreSQL.
 */
const KEY = 'cosecha-justa:db:v1';

export async function loadDb(): Promise<Db | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Db;
    return parsed && parsed.version === DB_VERSION ? parsed : null;
  } catch {
    return null;
  }
}

export async function saveDb(db: Db): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(db));
  } catch (e) {
    console.warn('No se pudo guardar localmente', e);
  }
}

export async function clearDb(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {
    /* sin acción */
  }
}
