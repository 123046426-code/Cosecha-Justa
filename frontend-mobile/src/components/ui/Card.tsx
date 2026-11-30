import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { borderWidth, colors, radius, shadows, spacing, type SpacingKey } from '../../theme';

export type CardVariant = 'elevated' | 'outlined' | 'tint' | 'accent' | 'brand';

type Props = {
  children: ReactNode;
  variant?: CardVariant;
  padding?: SpacingKey;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

const variantStyle: Record<CardVariant, ViewStyle> = {
  elevated: { backgroundColor: colors.surface.default, ...shadows.sm },
  outlined: { backgroundColor: colors.surface.default, borderWidth: borderWidth.thin, borderColor: colors.border.default },
  tint: { backgroundColor: colors.surface.tint },
  accent: { backgroundColor: colors.surface.accent },
  brand: { backgroundColor: colors.surface.brand },
};

/** Tarjeta base. Todas las tarjetas de la app (producto, pedido, resumen…) se construyen sobre ella. */
export function Card({ children, variant = 'elevated', padding = 4, onPress, accessibilityLabel, style }: Props) {
  const base = [styles.card, variantStyle[variant], { padding: spacing[padding] }];
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [base, pressed ? styles.pressed : null, style]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg },
  pressed: { opacity: 0.85 },
});
