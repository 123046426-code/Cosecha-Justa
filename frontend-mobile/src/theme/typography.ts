import type { TextStyle } from 'react-native';
import { fontFamily } from './fonts';

/**
 * COSECHA JUSTA — Jerarquía tipográfica
 *
 * Cada variante define familia, tamaño, interlineado y tracking.
 * Interlineado ≥ 1.25× el tamaño para mantener legibilidad.
 * Las variantes se consumirán desde un componente <AppText variant="..."> (entrega posterior).
 */
export const typography = {
  // Títulos (Fraunces)
  display: {
    fontFamily: fontFamily.displayBold,
    fontSize: 34,
    lineHeight: 42,
    letterSpacing: -0.5,
  },
  h1: {
    fontFamily: fontFamily.displayBold,
    fontSize: 28,
    lineHeight: 36,
    letterSpacing: -0.3,
  },
  h2: {
    fontFamily: fontFamily.displaySemiBold,
    fontSize: 24,
    lineHeight: 32,
    letterSpacing: -0.2,
  },
  h3: {
    fontFamily: fontFamily.displaySemiBold,
    fontSize: 20,
    lineHeight: 28,
  },

  // Texto (Inter)
  title: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 18,
    lineHeight: 26,
  },
  bodyLarge: {
    fontFamily: fontFamily.bodyRegular,
    fontSize: 17,
    lineHeight: 26,
  },
  body: {
    fontFamily: fontFamily.bodyRegular,
    fontSize: 15,
    lineHeight: 22,
  },
  bodySmall: {
    fontFamily: fontFamily.bodyRegular,
    fontSize: 13,
    lineHeight: 19,
  },
  label: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 14,
    lineHeight: 20,
  },
  caption: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 12,
    lineHeight: 16,
  },
  overline: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },

  // Interfaz
  button: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 16,
    lineHeight: 20,
  },
  buttonSmall: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: 14,
    lineHeight: 18,
  },

  // Precios (productos): números destacados
  price: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.3,
  },
  priceSmall: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 17,
    lineHeight: 24,
  },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;
