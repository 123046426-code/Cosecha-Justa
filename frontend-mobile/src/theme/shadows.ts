import { Platform, type ViewStyle } from 'react-native';
import { derived } from './colors';

/**
 * COSECHA JUSTA — Sombras (elevaciones)
 * iOS y web usan shadow*; Android usa `elevation`.
 * El color de sombra es el "ink" verde oscuro, más cálido que el negro puro.
 */
const make = (
  offsetY: number,
  opacity: number,
  blur: number,
  elevation: number,
): ViewStyle =>
  Platform.select({
    android: { elevation },
    default: {
      shadowColor: derived.neutral.ink,
      shadowOffset: { width: 0, height: offsetY },
      shadowOpacity: opacity,
      shadowRadius: blur,
    },
  }) ?? {};

export const shadows = {
  none: make(0, 0, 0, 0),
  sm: make(1, 0.06, 3, 1), // tarjetas en reposo
  md: make(3, 0.1, 8, 3), // tarjetas elevadas, barra superior
  lg: make(8, 0.14, 16, 8), // modales, menús flotantes
} satisfies Record<string, ViewStyle>;

export type ShadowKey = keyof typeof shadows;
