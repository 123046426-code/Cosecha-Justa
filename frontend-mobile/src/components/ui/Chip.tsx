import { Pressable, StyleSheet } from 'react-native';
import { borderWidth, colors, radius, spacing } from '../../theme';
import { AppText } from './AppText';

type Props = { label: string; selected?: boolean; onPress?: () => void; emoji?: string };

/** Filtro tipo "píldora" (categorías, estados). */
export function Chip({ label, selected, onPress, emoji }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.chip,
        selected ? styles.selected : null,
        pressed && !selected ? { backgroundColor: colors.surface.tint } : null,
      ]}
    >
      <AppText variant="label" color={selected ? colors.text.onBrand : colors.text.primary}>
        {emoji ? `${emoji} ` : ''}
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    paddingHorizontal: spacing[4],
    borderRadius: radius.pill,
    borderWidth: borderWidth.thin,
    borderColor: colors.border.default,
    backgroundColor: colors.surface.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { backgroundColor: colors.action.primary.background, borderColor: colors.action.primary.background },
});
