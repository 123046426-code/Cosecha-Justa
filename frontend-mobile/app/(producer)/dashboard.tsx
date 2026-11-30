import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppText, Button, Card, ChangeLabel, FadeInView, InlineMessage, SalesChart, ScreenContainer, ScreenHeader, SectionHeader, StatCard } from '@/components';
import { unitName } from '@/constants/catalog';
import { salesStats } from '@/domain/sales';
import { producerStats } from '@/domain/stats';
import { useApp } from '@/store/AppStore';
import { colors, spacing } from '@/theme';
import { formatMoney, formatQty } from '@/utils/format';

/** Resumen del productor: pedidos por atender, ventas básicas y productos más vendidos. */
export default function Dashboard() {
  const router = useRouter();
  const { db, producer } = useApp();
  if (!producer) return null;
  const s = producerStats(db, producer.id);
  const week = salesStats(db, producer.id, 'day', new Date());

  return (
    <ScreenContainer inTabs header={<ScreenHeader title={`Hola, ${producer.ownerName.split(' ')[0]}`} subtitle={producer.farmName} right={<Button label="Ayuda" icon="help" variant="secondary" size="sm" onPress={() => router.push('/producer-help')} />} />}>
      {s.pendingCount > 0 ? (
        <Card variant="accent" onPress={() => router.push('/received-orders')}>
          <View style={{ gap: spacing[3] }}>
            <AppText variant="title">Tienes {s.pendingCount} {s.pendingCount === 1 ? 'pedido nuevo' : 'pedidos nuevos'} por responder</AppText>
            <Button label="Ver pedidos nuevos" onPress={() => router.push('/received-orders')} fullWidth />
          </View>
        </Card>
      ) : (
        <InlineMessage tone="success" text="No tienes pedidos pendientes por responder." />
      )}
      {s.outOfStockCount > 0 ? (
        <InlineMessage tone="warning" text={`${s.outOfStockCount} ${s.outOfStockCount === 1 ? 'producto publicado está agotado' : 'productos publicados están agotados'}. Actualiza tus existencias.`} />
      ) : null}

      <SectionHeader title="Resumen de ventas" />
      <FadeInView style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3] }}>
        <StatCard label="Vendido (entregado)" value={formatMoney(s.deliveredRevenue)} icon="cash" />
        <StatCard label="Por entregar" value={formatMoney(s.inProgressRevenue)} icon="time" tone="accent" />
        <StatCard label="Pedidos entregados" value={String(s.deliveredCount)} icon="orders" tone="earth" />
        <StatCard label="Productos publicados" value={String(s.publishedCount)} icon="products" tone="tint" />
      </FadeInView>

      <SectionHeader title="Últimos 7 días" actionLabel="Ver más" onAction={() => router.push('/sales')} />
      <Card variant="outlined">
        {week.windowOrders === 0 ? (
          <AppText color={colors.text.secondary}>Cuando entregues pedidos, aquí verás cómo van tus ventas de la semana.</AppText>
        ) : (
          <View style={{ gap: spacing[3] }}>
            <SalesChart data={week.buckets.map((b) => ({ label: b.label, value: b.revenue, highlight: b.isCurrent }))} />
            <ChangeLabel summary={week.summary} />
          </View>
        )}
      </Card>
      <Button label="Ver historial y estadísticas de ventas" icon="chart" variant="secondary" fullWidth onPress={() => router.push('/sales')} />

      <SectionHeader title="Lo que más vendes" />
      {s.topProducts.length === 0 ? (
        <InlineMessage tone="info" text="Cuando aceptes y entregues pedidos, aquí verás tus productos más vendidos." />
      ) : (
        <Card variant="outlined">
          {s.topProducts.map((p, i) => (
            <View key={p.name} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[3], paddingVertical: spacing[2] }}>
              <AppText variant="h3" color={colors.text.accent}>{i + 1}</AppText>
              <View style={{ flex: 1 }}>
                <AppText variant="label">{p.name}</AppText>
                <AppText variant="caption" color={colors.text.secondary}>{formatQty(p.quantity)} {unitName(p.unit as never, p.quantity)}</AppText>
              </View>
              <AppText variant="label">{formatMoney(p.revenue)}</AppText>
            </View>
          ))}
        </Card>
      )}

      <SectionHeader title="Acciones rápidas" />
      <Button label="Registrar un producto" icon="add" size="lg" fullWidth onPress={() => router.push('/product-form')} />
      <Button label="Administrar mis productos" icon="products" variant="secondary" fullWidth onPress={() => router.push('/my-products')} />
    </ScreenContainer>
  );
}
