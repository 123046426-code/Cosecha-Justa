// expo-constants se carga con require para que este archivo también funcione en las pruebas con Node (scripts/verify-api.ts).
let Constants: { expoConfig?: { hostUri?: string } | null } = {};
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Constants = require('expo-constants').default ?? {};
} catch {
  /* fuera de Expo */
}

/**
 * Dirección de la API (FastAPI).
 *
 * Orden de prioridad:
 *  1. EXPO_PUBLIC_API_URL (ver .env.example), por ejemplo
 *       EXPO_PUBLIC_API_URL=http://192.168.1.70:8000/api/v1
 *  2. Automática en desarrollo: la IP de la computadora que ejecuta `npx expo start`
 *     (la misma que usa Expo Go para descargar la app) con el puerto 8000.
 *  3. localhost para desarrollo local sin Expo Go.
 *
 * Nunca se usa `localhost` desde un teléfono físico: para el teléfono, "localhost" es el propio teléfono.
 */
const API_PORT = 8000;

function fromExpoHost(): string | null {
  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as { manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } } }).manifest2?.extra?.expoGo?.debuggerHost;
  if (!hostUri) return null;
  const host = hostUri.split(':')[0];
  if (!host || host === 'localhost' || host === '127.0.0.1') return null;
  return `http://${host}:${API_PORT}/api/v1`;
}

const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
const expoHostApiUrl = fromExpoHost();

if (process.env.NODE_ENV === 'production' && !configuredApiUrl && !expoHostApiUrl) {
  console.warn('[Cosecha Justa] EXPO_PUBLIC_API_URL no está definido; se utilizará fallback local.');
}

export const API_URL: string = (configuredApiUrl || expoHostApiUrl || `http://localhost:${API_PORT}/api/v1`).replace(/\/+$/, '');

/** Tiempo máximo de espera de cada petición. */
export const REQUEST_TIMEOUT_MS = 12000;
