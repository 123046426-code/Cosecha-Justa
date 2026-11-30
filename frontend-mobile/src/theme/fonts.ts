/**
 * COSECHA JUSTA — Fuentes
 *
 * Títulos: Fraunces (serif con carácter; transmite tradición y confianza).
 * Texto e interfaz: Inter (sans legible en tamaños pequeños, buenos números para precios).
 *
 * En React Native el peso se elige con la familia, no con `fontWeight`.
 */
import { Fraunces_600SemiBold, Fraunces_700Bold } from '@expo-google-fonts/fraunces';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';

export const fontFamily = {
  displaySemiBold: 'Fraunces_600SemiBold',
  displayBold: 'Fraunces_700Bold',
  bodyRegular: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
} as const;

/** Se pasa a `useFonts()` en el layout raíz. Las claves coinciden con `fontFamily`. */
export const fontAssets = {
  Fraunces_600SemiBold,
  Fraunces_700Bold,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
};
