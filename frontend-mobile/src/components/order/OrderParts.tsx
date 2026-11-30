import { StyleSheet, View } from 'react-native';
import { getCategory, ORDER_FLOW, ORDER_STATUS, productEmoji } from '../../constants/catalog';
import { orderQuantityLabel } from '../../domain/orders';
import { colors, radius, spacing } from '../../theme';
import type { Order, OrderStatus } from '../../types';
import { formatDate, formatMoney } from '../../utils/format';
import { AppText } from '../ui/AppText';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { Icon } from '../ui/Icon';

export function StatusBadge({ status }: { status: OrderStatus }) {
  const s = ORDER_STATUS[status];
  return <Badge label={s.label} tone={s.tone} />;
}

/** Tarjeta de pedido para listas. `perspective` decide si se muestra al productor o al consumidor. */
export function OrderCard({ order, perspective, onPress }: { order: Order; perspective: 'consumer' | 'producer'; onPress: () => void }) {
  const who = perspective === 'consumer' ? order.producerName : order.consumerName;
  const names = order.items.map((i) => i.name).join(', ');
  return (
    <Card onPress={onPress} accessibilityLabel={`Pedido ${order.number}, ${ORDER_STATUS[order.status].label}`}>
      <View style={styles.top}>
        <AppText variant="label">{order.number}</AppText>
        <StatusBadge status={order.status} />
      </View>
      <AppText variant="title" numberOfLines={1} style={{ marginTop: spacing[2] }}>{who}</AppText>
      <AppText variant="bodySmall" color={colors.text.secondary} numberOfLines={2}>
        {order.items.length} {order.items.length === 1 ? 'producto' : 'productos'} · {names}
      </AppText>
      <View style={styles.bottom}>
        <AppText variant="caption" color={colors.text.muted}>{formatDate(order.createdAt)}</AppText>
        <AppText variant="priceSmall" color={colors.text.link}>{formatMoney(order.total)}</AppText>
      </View>
    </Card>
  );
}

/** Seguimiento del pedido: cada paso con su fecha. Si fue rechazado o cancelado, lo muestra al final. */
export function OrderTimeline({ order }: { order: Order }) {
  const reached = new Map(order.history.map((h) => [h.status, h.at]));
  const closed = order.status === 'rejected' || order.status === 'cancelled';
  const steps: OrderStatus[] = closed
    ? [...ORDER_FLOW.filter((s) => reached.has(s)), order.status]
    : ORDER_FLOW;
  return (
    <View style={{ gap: 0 }}>
      {steps.map((s, i) => {
        const done = reached.has(s);
        const bad = s === 'rejected' || s === 'cancelled';
        const dot = bad ? colors.feedback.error.foreground : done ? colors.action.primary.background : colors.border.default;
        return (
          <View key={s} style={styles.step}>
            <View style={styles.rail}>
              <View style={[styles.dot, { backgroundColor: dot }]}>
                {done ? <Icon name={bad ? 'close' : 'check'} size="xs" color={colors.text.onBrand} /> : null}
              </View>
              {i < steps.length - 1 ? <View style={[styles.line, { backgroundColor: reached.has(steps[i + 1]) ? colors.action.primary.background : colors.border.default }]} /> : null}
            </View>
            <View style={{ flex: 1, paddingBottom: spacing[4] }}>
              <AppText variant="label" color={done ? colors.text.primary : colors.text.muted}>{ORDER_STATUS[s].label}</AppText>
              {done ? <AppText variant="caption" color={colors.text.secondary}>{formatDate(reached.get(s) as string)}</AppText> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Lista de productos del pedido con cantidades, precios y total. */
export function OrderItems({ order }: { order: Order }) {
  return (
    <Card variant="outlined">
      {order.items.map((i) => (
        <View key={i.productId} style={styles.item}>
          <View style={[styles.itemIcon, { backgroundColor: getCategory(i.category).tint }]}>
            <AppText>{productEmoji(i.name, i.category)}</AppText>
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="label" numberOfLines={1}>{i.name}</AppText>
            <AppText variant="caption" color={colors.text.secondary}>{orderQuantityLabel(i)} × {formatMoney(i.price)}</AppText>
          </View>
          <AppText variant="label">{formatMoney(i.price * i.quantity)}</AppText>
        </View>
      ))}
      <View style={styles.total}>
        <AppText variant="title">Total</AppText>
        <AppText variant="price" color={colors.text.link}>{formatMoney(order.total)}</AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing[3] },
  step: { flexDirection: 'row', gap: spacing[3] },
  rail: { alignItems: 'center', width: 24 },
  dot: { width: 24, height: 24, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  line: { width: 2, flex: 1, minHeight: 16 },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing[3], paddingVertical: spacing[2] },
  itemIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  total: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing[2], paddingTop: spacing[3], borderTopWidth: 1, borderTopColor: colors.border.default },
});
