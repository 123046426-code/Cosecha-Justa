import { StyleSheet } from 'react-native';

/** COSECHA JUSTA — Radios de borde y grosores */
export const radius = {
  none: 0,
  sm: 6, // chips pequeños, etiquetas
  md: 10, // botones, campos
  lg: 16, // tarjetas
  xl: 24, // hojas inferiores, modales
  pill: 999, // chips, insignias, avatares
} as const;

export const borderWidth = {
  hairline: StyleSheet.hairlineWidth,
  thin: 1,
  medium: 2, // foco y estados de error
} as const;
