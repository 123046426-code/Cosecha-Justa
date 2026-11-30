import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { borderWidth, colors, radius, spacing } from '../../theme';
import type { IconName } from '../../theme/icons';
import { AppText } from './AppText';
import { Icon } from './Icon';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'accent' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

type Props = {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
};

const SIZES = {
  sm: { height: 36, paddingX: spacing[3], text: 'buttonSmall', icon: 'xs' },
  md: { height: 48, paddingX: spacing[5], text: 'button', icon: 'sm' },
  lg: { height: 56, paddingX: spacing[6], text: 'button', icon: 'sm' },
} as const;

function palette(variant: ButtonVariant, pressed: boolean, inactive: boolean) {
  const clear = 'transparent';
  if (inactive) {
    const outlined = variant === 'secondary' || variant === 'danger';
    return {
      bg: outlined || variant === 'tertiary' ? clear : colors.action.disabled.background,
      fg: colors.action.disabled.text,
      border: outlined ? colors.action.disabled.background : clear,
    };
  }
  switch (variant) {
    case 'primary':
      return { bg: pressed ? colors.action.primary.pressed : colors.action.primary.background, fg: colors.action.primary.text, border: clear };
    case 'accent':
      return { bg: pressed ? colors.action.accent.pressed : colors.action.accent.background, fg: colors.action.accent.text, border: clear };
    case 'secondary':
      return { bg: pressed ? colors.surface.tint : clear, fg: colors.text.link, border: colors.border.focus };
    case 'danger':
      return { bg: pressed ? colors.feedback.error.background : clear, fg: colors.feedback.error.foreground, border: colors.border.error };
    default:
      return { bg: pressed ? colors.surface.tint : clear, fg: colors.text.link, border: clear };
  }
}

export function Button({ label, onPress, variant = 'primary', size = 'md', icon, loading, disabled, fullWidth, style }: Props) {
  const inactive = !!(disabled || loading);
  const s = SIZES[size];
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: !!loading }}
      hitSlop={size === 'sm' ? 6 : undefined}
      style={({ pressed }) => {
        const c = palette(variant, pressed, inactive);
        return [
          styles.base,
          { minHeight: s.height, paddingHorizontal: s.paddingX, backgroundColor: c.bg, borderColor: c.border },
          fullWidth ? styles.full : null,
          pressed && !inactive ? { transform: [{ scale: 0.98 }] } : null,
          style,
        ];
      }}
    >
      {({ pressed }) => {
        const c = palette(variant, pressed, inactive);
        return (
          <View style={styles.content}>
            {loading ? <ActivityIndicator size="small" color={c.fg} /> : icon ? <Icon name={icon} size={s.icon} color={c.fg} /> : null}
            <AppText variant={s.text} color={c.fg} numberOfLines={1}>
              {label}
            </AppText>
          </View>
        );
      }}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    borderWidth: borderWidth.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  full: { alignSelf: 'stretch' },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing[2] },
});
