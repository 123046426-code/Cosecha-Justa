import { StyleSheet, View } from 'react-native';
import type { Tone } from '../../constants/catalog';
import { colors, radius, spacing } from '../../theme';
import type { IconName } from '../../theme/icons';
import { Button } from './Button';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { toneColors } from './Badge';

/** Mensaje en línea (éxito, aviso, error, información). */
export function InlineMessage({ tone = 'info', text, icon }: { tone?: Tone; text: string; icon?: IconName }) {
  const c = toneColors(tone);
  const defaultIcon: IconName = tone === 'success' ? 'checkCircle' : tone === 'error' || tone === 'warning' ? 'alert' : 'info';
  return (
    <View style={[styles.msg, { backgroundColor: c.bg }]} accessibilityRole="alert">
      <Icon name={icon ?? defaultIcon} size="sm" color={c.fg} />
      <AppText variant="bodySmall" color={c.fg} style={{ flex: 1 }}>
        {text}
      </AppText>
    </View>
  );
}

/** Pantalla/lista vacía con una acción sugerida. */
export function EmptyState({ emoji, title, message, actionLabel, onAction }: { emoji: string; title: string; message: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={styles.empty}>
      <AppText variant="display">{emoji}</AppText>
      <AppText variant="h3" align="center">{title}</AppText>
      <AppText color={colors.text.secondary} align="center">{message}</AppText>
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} style={{ marginTop: spacing[2] }} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  msg: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing[2], padding: spacing[3], borderRadius: radius.md },
  empty: { alignItems: 'center', gap: spacing[2], paddingVertical: spacing[10], paddingHorizontal: spacing[6] },
});
