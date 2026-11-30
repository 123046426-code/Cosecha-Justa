import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { colors, derived, radius, spacing } from '../../theme';
import { formatMoney, formatMoneyCompact } from '../../utils/format';
import { AppText } from '../ui/AppText';

export interface ChartDatum {
  label: string;
  value: number;
  /** Periodo en curso: se resalta con el verde de la marca; los demás van en verde suave. */
  highlight?: boolean;
}

const PLOT_HEIGHT = 132;

/** Una barra que "crece" desde la base. Altura animada con el motor de JS (pocas barras, sin costo apreciable). */
function Bar({ ratio, highlight, index }: { ratio: number; highlight?: boolean; index: number }) {
  const h = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(h, { toValue: ratio, duration: 450, delay: index * 45, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => h.stopAnimation();
  }, [h, ratio, index]);
  return (
    <Animated.View
      style={[
        styles.bar,
        { backgroundColor: highlight ? colors.action.primary.background : derived.green.muted },
        { height: h.interpolate({ inputRange: [0, 1], outputRange: [2, PLOT_HEIGHT] }) },
      ]}
    />
  );
}

/**
 * Gráfica de barras sencilla (sin librerías): una sola serie, una sola escala que parte de cero,
 * valor sobre cada barra y etiqueta del periodo debajo. Describe sus datos para lectores de pantalla.
 */
export function SalesChart({ data }: { data: ChartDatum[] }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const summary = data.map((d) => `${d.label}: ${formatMoney(d.value)}`).join('. ');
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Gráfica de ventas. ${summary}`}>
      <View style={styles.plot}>
        {data.map((d, i) => (
          <View key={`${d.label}-${i}`} style={styles.col}>
            <AppText variant="caption" color={d.value > 0 ? colors.text.primary : colors.text.muted} numberOfLines={1}>
              {d.value > 0 ? formatMoneyCompact(d.value) : '–'}
            </AppText>
            <View style={styles.barSlot}>
              <Bar ratio={d.value / max} highlight={d.highlight} index={i} />
            </View>
          </View>
        ))}
      </View>
      <View style={styles.axis} />
      <View style={styles.labels}>
        {data.map((d, i) => (
          <View key={`l-${d.label}-${i}`} style={styles.col}>
            <AppText variant="caption" color={d.highlight ? colors.text.link : colors.text.secondary} numberOfLines={1} style={d.highlight ? { fontWeight: '700' } : undefined}>
              {d.label}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  plot: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing[2], height: PLOT_HEIGHT + 24 },
  col: { flex: 1, alignItems: 'center', gap: spacing[1] },
  barSlot: { height: PLOT_HEIGHT, justifyContent: 'flex-end', alignItems: 'center', width: '100%' },
  bar: { width: '70%', maxWidth: 28, borderTopLeftRadius: radius.sm, borderTopRightRadius: radius.sm },
  axis: { height: 1, backgroundColor: colors.border.default, marginTop: 2 },
  labels: { flexDirection: 'row', gap: spacing[2], marginTop: spacing[1] },
});
