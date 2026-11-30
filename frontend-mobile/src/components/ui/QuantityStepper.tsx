import { Pressable, StyleSheet, View } from 'react-native';
import { borderWidth, colors, radius, spacing } from '../../theme';
import { formatQty, round2 } from '../../utils/format';
import { AppText } from './AppText';
import { Icon } from './Icon';

type Props = {
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  unit?: string;
  size?: 'sm' | 'md';
};

/** Control − / + para cantidades. Se detiene en el mínimo y en las existencias disponibles. */
export function QuantityStepper({ value, onChange, step = 1, min = 0, max = Infinity, unit, size = 'md' }: Props) {
  const dim = size === 'sm' ? 36 : 44;
  const canDec = value - step >= min - 1e-9;
  const canInc = value + step <= max + 1e-9;
  const Btn = ({ kind }: { kind: 'remove' | 'add' }) => {
    const enabled = kind === 'remove' ? canDec : canInc;
    return (
      <Pressable
        onPress={() => onChange(round2(kind === 'remove' ? Math.max(min, value - step) : Math.min(max, value + step)))}
        disabled={!enabled}
        hitSlop={size === 'sm' ? 4 : 0}
        accessibilityRole="button"
        accessibilityLabel={kind === 'remove' ? 'Quitar uno' : 'Agregar uno'}
        style={({ pressed }) => [
          styles.btn,
          { width: dim, height: dim },
          !enabled ? { backgroundColor: colors.action.disabled.background } : pressed ? { backgroundColor: colors.action.primary.pressed } : null,
        ]}
      >
        <Icon name={kind} size="sm" color={enabled ? colors.action.primary.text : colors.action.disabled.text} />
      </Pressable>
    );
  };
  return (
    <View style={styles.row}>
      <Btn kind="remove" />
      <View style={{ minWidth: size === 'sm' ? 56 : 72, alignItems: 'center' }}>
        <AppText variant="label">{formatQty(value)}</AppText>
        {unit ? <AppText variant="caption" color={colors.text.muted}>{unit}</AppText> : null}
      </View>
      <Btn kind="add" />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[1] },
  btn: {
    borderRadius: radius.pill,
    backgroundColor: colors.action.primary.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: borderWidth.hairline,
    borderColor: 'transparent',
  },
});
