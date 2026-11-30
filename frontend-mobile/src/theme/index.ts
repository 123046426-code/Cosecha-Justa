import { colors, brand, derived } from './colors';
import { typography } from './typography';
import { spacing, layout } from './spacing';
import { radius, borderWidth } from './radius';
import { shadows } from './shadows';

export { colors, brand, derived } from './colors';
export type { Colors } from './colors';
export { typography } from './typography';
export type { TypographyVariant } from './typography';
export { fontFamily, fontAssets } from './fonts';
export { spacing, layout } from './spacing';
export type { SpacingKey } from './spacing';
export { radius, borderWidth } from './radius';
export { shadows } from './shadows';
export type { ShadowKey } from './shadows';

/** Objeto único con todos los tokens. */
export const theme = {
  colors,
  brand,
  derived,
  typography,
  spacing,
  layout,
  radius,
  borderWidth,
  shadows,
} as const;
