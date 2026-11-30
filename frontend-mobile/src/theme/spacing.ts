/**
 * COSECHA JUSTA — Espaciados
 * Escala base de 4 px. Usar siempre estos valores para margin, padding y gap.
 */
export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const;

/** Medidas de maquetación compartidas por las pantallas. */
export const layout = {
  screenPaddingX: spacing[5], // 20
  sectionGap: spacing[8], // 32
  minTouchTarget: 44, // mínimo recomendado (iOS HIG / Material 48)
  maxContentWidth: 640, // limita el ancho en tablets / web
} as const;

export type SpacingKey = keyof typeof spacing;
