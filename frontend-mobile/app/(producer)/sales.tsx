import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import {
  AppText, Button, Card, ChangeLabel, Chip, EmptyState, FadeInView, InlineMessage, SaleCard, SalesChart, SalesSummaryRow,
  ScreenContainer, ScreenHeader, SectionHeader, TopProductsList,
} from '@/components';
import {
  historyCounts, historyOrders, ordersTotal, periodSummary, PERIOD_TEXT, salesStats, type HistoryFilter, type Period,
} from '@/domain/sales';
import { useApp } from '@/store/AppStore';
import { colors, spacing } from '@/theme';
import { formatMoney } from '@/utils/format';

type Section = 'history' | 'stats';

const FILTERS: { id: HistoryFilter; label: string; empty: { emoji: string; title: string; message: string } }[] = [
  { id: 'delivered', label: 'Entregadas', empty: { emoji: '🧾', title: 'Aún no tienes ventas entregadas', message: 'Cuando marques un pedido como entregado, aparecerá aquí con su total.' } },
  { id: 'active', label: 'Por entregar', empty: { emoji: '🚚', title: 'No tienes pedidos por entregar', message: 'Aquí verás los pedidos que ya aceptaste y todavía no entregas.' } },
  { id: 'closed', label: 'No concretadas', empty: { emoji: '📭', title: 'Nada por aquí', message: 'Aquí aparecen los pedidos rechazados o cancelados.' } },
];
const PERIODS: Period[] = ['day', 'week', 'month'];

/** Ventas del productor: historial detallado y estadísticas con gráfica. */
export default function Sales() {
  const router = useRouter();
  const { db, producer } = useApp();
  const [section, setSection] = useState<Section>('history');
  const [filter, setFilter] = useState<HistoryFilter>('delivered');
  const [period, setPeriod] = useState<Period>('day');
  // `db` cambia cuando hay pedidos nuevos; la hora se toma al recalcular.
  const now = useMemo(() => new Date(), [db]);
  if (!producer) return null;

  const counts = historyCounts(db, producer.id);
  const orders = historyOrders(db, producer.id, filter);
  const stats = salesStats(db, producer.id, period, now);
  const summaries = PERIODS.map((p) => periodSummary(db, producer.id, p, now));
  const text = PERIOD_TEXT[period];
  const active = FILTERS.find((f) => f.id === filter) ?? FILTERS[0];

  return (
    <ScreenContainer inTabs header={<ScreenHeader title="Mis ventas" subtitle="Historial y estadísticas" />}>
      <View style={{ flexDirection: 'row', gap: spacing[2] }}>
        <Chip label="Historial" selected={section === 'history'} onPress={() => setSection('history')} />
        <Chip label="Estadísticas" selected={section === 'stats'} onPress={() => setSection('stats')} />
      </View>

      {section === 'history' ? (
        <FadeInView key="history" style={{ gap: spacing[5] }}>
          <SalesSummaryRow items={summaries} />
          <InlineMessage tone="info" text="Una venta cuenta cuando marcas el pedido como entregado." />

          <View style={{ flexDirection: 'row', gap: spacing[2], flexWrap: 'wrap' }}>
            {FILTERS.map((f) => (
              <Chip key={f.id} label={`${f.label} (${counts[f.id]})`} selected={filter === f.id} onPress={() => setFilter(f.id)} />
            ))}
          </View>

          {orders.length === 0 ? (
            <EmptyState {...active.empty} actionLabel="Ver mis pedidos" onAction={() => router.push('/received-orders')} />
          ) : (
            <View key={filter} style={{ gap: spacing[3] }}>
              <Card variant="tint">
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <AppText variant="label">{orders.length} {orders.length === 1 ? 'pedido' : 'pedidos'}</AppText>
                  <AppText variant="price" color={colors.text.link}>{formatMoney(ordersTotal(orders))}</AppText>
                </View>
                {filter !== 'delivered' ? (
                  <AppText variant="caption" color={colors.text.secondary}>
                    {filter === 'active' ? 'Este importe todavía no cuenta como venta.' : 'Estos pedidos no suman a tus ventas.'}
                  </AppText>
                ) : null}
              </Card>
              {orders.map((o, i) => (
                <FadeInView key={o.id} index={i}>
                  <SaleCard order={o} onPress={() => router.push(`/producer-order/${o.id}`)} />
                </FadeInView>
              ))}
            </View>
          )}
        </FadeInView>
      ) : (
        <FadeInView key={`stats-${period}`} style={{ gap: spacing[5] }}>
          <View style={{ flexDirection: 'row', gap: spacing[2], flexWrap: 'wrap' }}>
            {PERIODS.map((p) => (
              <Chip key={p} label={PERIOD_TEXT[p].chip} selected={period === p} onPress={() => setPeriod(p)} />
            ))}
          </View>

          <Card variant="tint">
            <View style={{ gap: spacing[1] }}>
              <AppText variant="overline" color={colors.text.secondary}>{text.current}</AppText>
              <AppText variant="display" color={colors.text.link}>{formatMoney(stats.summary.revenue)}</AppText>
              <ChangeLabel summary={stats.summary} />
              <AppText variant="caption" color={colors.text.secondary}>
                Antes ({text.previous}): {formatMoney(stats.summary.previousRevenue)} · {stats.summary.orders} {stats.summary.orders === 1 ? 'pedido' : 'pedidos'} ahora
              </AppText>
            </View>
          </Card>

          <SectionHeader title={text.chart} />
          {stats.windowOrders === 0 ? (
            <EmptyState emoji="📊" title="Todavía no hay ventas en este periodo" message="Cuando entregues pedidos, aquí verás la gráfica de tus ventas." />
          ) : (
            <>
              <Card variant="outlined">
                <SalesChart data={stats.buckets.map((b) => ({ label: b.label, value: b.revenue, highlight: b.isCurrent }))} />
              </Card>
              <View style={{ flexDirection: 'row', gap: spacing[3] }}>
                <Card variant="outlined" style={{ flex: 1 }}>
                  <AppText variant="caption" color={colors.text.secondary}>Total del periodo</AppText>
                  <AppText variant="priceSmall" color={colors.text.link}>{formatMoney(stats.windowRevenue)}</AppText>
                  <AppText variant="caption" color={colors.text.secondary}>{stats.windowOrders} {stats.windowOrders === 1 ? 'pedido' : 'pedidos'}</AppText>
                </Card>
                <Card variant="outlined" style={{ flex: 1 }}>
                  <AppText variant="caption" color={colors.text.secondary}>Promedio por pedido</AppText>
                  <AppText variant="priceSmall" color={colors.text.link}>{formatMoney(stats.averageTicket)}</AppText>
                  <AppText variant="caption" color={colors.text.secondary}>entregado</AppText>
                </Card>
              </View>

              <SectionHeader title="Productos más vendidos" />
              <TopProductsList items={stats.topProducts} />
            </>
          )}
          <Button label="Ver historial de ventas" icon="orders" variant="secondary" fullWidth onPress={() => setSection('history')} />
        </FadeInView>
      )}
    </ScreenContainer>
  );
}
