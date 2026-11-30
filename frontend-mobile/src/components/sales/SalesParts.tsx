import { StyleSheet, View } from 'react-native';
import { ORDER_STATUS, productEmoji, getCategory } from '../../constants/catalog';
import { orderQuantityLabel } from '../../domain/orders';
import { historyDate, PERIOD_TEXT, type Period, type PeriodSummary, type TopProduct } from '../../domain/sales';
import { colors, derived, radius, spacing } from '../../theme';
import type { Order } from '../../types';
import { formatDate, formatMoney, formatQty } from '../../utils/format';
import { unitName } from '../../constants/catalog';
import { AppText } from '../ui/AppText';
import { Card } from '../ui/Card';
import { Icon } from '../ui/Icon';
import { StatusBadge } from '../order/OrderParts';

/** Variación contra el periodo anterior: ▲ verde, ▼ café/dorado oscuro; siempre con texto. */
export function ChangeLabel({ summary }: { summary: PeriodSummary }) {
  const prev = PERIOD_TEXT[summary.period].previous;
  if (summary.changePct === null) {
    return <AppText variant="caption" color={colors.text.muted}>Sin ventas {prev}</AppText>;
  }
  const up = summary.changePct >= 0;
  const color = up ? colors.text.link : colors.text.accent;
  return (
    <View style={styles.change}>
      <Icon name={up ? 'trendUp' : 'trendDown'} size="xs" color={color} />
      <AppText variant="caption" color={color}>{up ? '+' : ''}{summary.changePct} % vs {prev}</AppText>
    </View>
  );
}

/** Tres tarjetas: hoy, esta semana y este mes. */
export function SalesSummaryRow({ items }: { items: PeriodSummary[] }) {
  return (
    <View style={styles.row}>
      {items.map((s) => (
        <View key={s.period} style={styles.tile} accessible accessibilityLabel={`${PERIOD_TEXT[s.period].current}: ${formatMoney(s.revenue)}, ${s.orders} pedidos`}>
          <AppText variant="overline" color={colors.text.secondary}>{PERIOD_TEXT[s.period].current}</AppText>
          <AppText variant="priceSmall" color={colors.text.link} numberOfLines={1} adjustsFontSizeToFit>{formatMoney(s.revenue)}</AppText>
          <AppText variant="caption" color={colors.text.secondary}>{s.orders} {s.orders === 1 ? 'pedido' : 'pedidos'}</AppText>
        </View>
      ))}
    </View>
  );
}

/** Una venta del historial: fecha, consumidor, productos con cantidades, total y estado. */
export function SaleCard({ order, onPress }: { order: Order; onPress: () => void }) {
  return (
    <Card onPress={onPress} accessibilityLabel={`Pedido ${order.number}, ${order.consumerName}, ${formatMoney(order.total)}, ${ORDER_STATUS[order.status].label}`}>
      <View style={styles.top}>
        <View style={{ flex: 1 }}>
          <AppText variant="title" numberOfLines={1}>{order.consumerName}</AppText>
          <AppText variant="caption" color={colors.text.muted}>{order.number} · {formatDate(historyDate(order))}</AppText>
        </View>
        <StatusBadge status={order.status} />
      </View>
      <View style={styles.items}>
        {order.items.map((i) => (
          <View key={i.productId} style={styles.itemRow}>
            <View style={[styles.emoji, { backgroundColor: getCategory(i.category).tint }]}>
              <AppText variant="bodySmall">{productEmoji(i.name, i.category)}</AppText>
            </View>
            <AppText variant="bodySmall" style={{ flex: 1 }} numberOfLines={1}>{i.name}</AppText>
            <AppText variant="bodySmall" color={colors.text.secondary}>{orderQuantityLabel(i)}</AppText>
          </View>
        ))}
      </View>
      <View style={styles.bottom}>
        <AppText variant="caption" color={colors.text.link}>Ver detalle</AppText>
        <AppText variant="priceSmall" color={colors.text.link}>{formatMoney(order.total)}</AppText>
      </View>
    </Card>
  );
}

/** Ranking de productos con barra proporcional al importe vendido. */
export function TopProductsList({ items }: { items: TopProduct[] }) {
  const max = Math.max(...items.map((p) => p.revenue), 1);
  return (
    <Card variant="outlined">
      <View style={{ gap: spacing[4] }}>
        {items.map((p, i) => (
          <View key={p.productId} style={{ gap: spacing[1] }} accessible accessibilityLabel={`${i + 1}. ${p.name}, ${formatQty(p.quantity)} ${unitName(p.unit as never, p.quantity)}, ${formatMoney(p.revenue)}`}>
            <View style={styles.topRow}>
              <AppText variant="h3" color={colors.text.accent} style={{ width: 24 }}>{i + 1}</AppText>
              <View style={{ flex: 1 }}>
                <AppText variant="label" numberOfLines={1}>{p.name}</AppText>
                <AppText variant="caption" color={colors.text.secondary}>{formatQty(p.quantity)} {unitName(p.unit as never, p.quantity)} vendidos</AppText>
              </View>
              <AppText variant="label">{formatMoney(p.revenue)}</AppText>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${Math.max((p.revenue / max) * 100, 4)}%` }]} />
            </View>
          </View>
        ))}
      </View>
    </Card>
  );
}

export type { Period };

const styles = StyleSheet.create({
  change: { flexDirection: 'row', alignItems: 'center', gap: spacing[1] },
  row: { flexDirection: 'row', gap: spacing[2] },
  tile: { flex: 1, gap: 2, padding: spacing[3], borderRadius: radius.lg, backgroundColor: colors.surface.tint },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing[2] },
  items: { marginTop: spacing[3], gap: spacing[2] },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  emoji: { width: 28, height: 28, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing[3], paddingTop: spacing[3], borderTopWidth: 1, borderTopColor: colors.border.default },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  track: { height: 6, borderRadius: radius.pill, backgroundColor: derived.neutral.surfaceMuted, overflow: 'hidden' },
  fill: { height: 6, borderRadius: radius.pill, backgroundColor: derived.green.muted },
});
