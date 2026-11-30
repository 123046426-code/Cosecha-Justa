import { Pressable, StyleSheet, View } from 'react-native';
import { borderWidth, colors, radius, spacing } from '../../theme';
import type { IconName } from '../../theme/icons';
import { AppText } from './AppText';
import { Icon } from './Icon';

type Props = {
  title: string;
  description?: string;
  icon?: IconName;
  emoji?: string;
  selected: boolean;
  onPress: () => void;
  /** 'radio' = una opción · 'check' = varias opciones */
  mode?: 'radio' | 'check';
  disabled?: boolean;
};

/** Opción grande y clara para elegir (perfil, tipo de entrega…). */
export function OptionCard({ title, description, icon, emoji, selected, onPress, mode = 'radio', disabled }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={mode === 'radio' ? 'radio' : 'checkbox'}
      accessibilityState={{ selected, checked: selected, disabled: !!disabled }}
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.card,
        selected ? styles.selected : null,
        pressed ? { opacity: 0.85 } : null,
        disabled ? { opacity: 0.5 } : null,
      ]}
    >
      {emoji ? <AppText variant="h2">{emoji}</AppText> : icon ? <Icon name={icon} size="md" color={selected ? colors.text.link : colors.text.secondary} /> : null}
      <View style={styles.texts}>
        <AppText variant="label">{title}</AppText>
        {description ? (
          <AppText variant="bodySmall" color={colors.text.secondary}>
            {description}
          </AppText>
        ) : null}
      </View>
      <View style={[styles.indicator, mode === 'check' ? { borderRadius: radius.sm } : null, selected ? styles.indicatorOn : null]}>
        {selected ? <Icon name="check" size="xs" color={colors.text.onBrand} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    padding: spacing[4],
    borderRadius: radius.lg,
    borderWidth: borderWidth.medium,
    borderColor: colors.border.default,
    backgroundColor: colors.surface.default,
  },
  selected: { borderColor: colors.border.focus, backgroundColor: colors.surface.tint },
  texts: { flex: 1, gap: 2 },
  indicator: {
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    borderWidth: borderWidth.medium,
    borderColor: colors.border.input,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface.default,
  },
  indicatorOn: { backgroundColor: colors.action.primary.background, borderColor: colors.action.primary.background },
});
