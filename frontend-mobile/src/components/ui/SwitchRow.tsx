import { StyleSheet, Switch, View } from 'react-native';
import { colors, spacing } from '../../theme';
import { AppText } from './AppText';

export function SwitchRow({ label, description, value, onValueChange }: { label: string; description?: string; value: boolean; onValueChange: (v: boolean) => void }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="label">{label}</AppText>
        {description ? <AppText variant="bodySmall" color={colors.text.secondary}>{description}</AppText> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.border.input, true: colors.action.primary.background }}
        thumbColor={colors.surface.default}
        accessibilityLabel={label}
      />
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] } });
