import type { useRouter } from 'expo-router';

type Router = ReturnType<typeof useRouter>;

/** Regresa a la pantalla anterior; si no hay historial (enlace directo), va al inicio. */
export function goBack(router: Router) {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
