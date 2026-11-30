import { StyleSheet, View } from 'react-native';
import type { Tone } from '../../constants/catalog';
import { colors, radius, spacing } from '../../theme';
import type { IconName } from '../../theme/icons';
import { AppText } from './AppText';
import { Icon } from './Icon';

export function toneColors(tone: Tone): { bg: string; fg: string } {
  if (tone === 'neutral') return { bg: colors.surface.muted, fg: colors.text.secondary };
  const f = colors.feedback[tone];
  return { bg: f.background, fg: f.foreground };
}

export function Badge({ label, tone = 'neutral', icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const c = toneColors(tone);
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      {icon ? <Icon name={icon} size="xs" color={c.fg} /> : null}
      <AppText variant="caption" color={c.fg}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: radius.pill,
  },
});
