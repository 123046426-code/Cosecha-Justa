import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppText, Button, Card, EmptyState, Icon, InlineMessage, OrderItems, OrderTimeline, RatingStars, ScreenContainer, ScreenHeader, SectionHeader, StatusBadge } from '@/components';
import { DELIVERY_METHODS, NEXT_ACTION_LABEL, ORDER_STATUS } from '@/constants/catalog';
import { useApp } from '@/store/AppStore';
import { colors, spacing } from '@/theme';
import type { OrderStatus } from '@/types';
import { confirmAction } from '@/utils/confirm';
import { formatDate } from '@/utils/format';
import { goBack } from '@/utils/navigation';

const NEXT: Partial<Record<OrderStatus, OrderStatus>> = { pending: 'accepted', accepted: 'preparing', preparing: 'ready', ready: 'delivered' };

/** Detalle del pedido para el productor: aceptar, rechazar y actualizar el estado. */
export default function ProducerOrderDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db, producer, updateOrderStatus } = useApp();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const order = db.orders.find((o) => o.id === id && o.producerId === producer?.id);

  if (!order) {
    return (
      <ScreenContainer header={<ScreenHeader title="Pedido" onBack={() => goBack(router)} />}>
        <EmptyState emoji="📦" title="Pedido no encontrado" message="Regresa a la lista de pedidos." actionLabel="Ver pedidos" onAction={() => router.replace('/received-orders')} />
      </ScreenContainer>
    );
  }
  const consumer = db.users.find((u) => u.id === order.consumerId);
  const method = DELIVERY_METHODS[order.deliveryMethod];
  const next = NEXT[order.status];
  const change = async (s: OrderStatus) => {
    if (busy) return;
    setBusy(true);
    const r = await updateOrderStatus(order.id, s);
    setBusy(false);
    setError(r.ok ? '' : r.error);
  };

  return (
    <ScreenContainer
      header={<ScreenHeader title={`Pedido ${order.number}`} subtitle={formatDate(order.createdAt)} onBack={() => goBack(router)} />}
      footer={
        next ? (
          <>
            <Button label={NEXT_ACTION_LABEL[next] ?? 'Continuar'} size="lg" fullWidth loading={busy} onPress={() => change(next)} />
            {order.status === 'pending' ? (
              <Button
                label="Rechazar pedido"
                variant="danger"
                fullWidth
                onPress={() => confirmAction('¿Rechazar este pedido?', 'El consumidor será notificado y las existencias reservadas volverán a estar disponibles.', 'Sí, rechazar', () => change('rejected'), true)}
              />
            ) : null}
          </>
        ) : undefined
      }
    >
      <Card variant={order.status === 'pending' ? 'accent' : 'tint'}>
        <View style={{ gap: spacing[2] }}>
          <StatusBadge status={order.status} />
          <AppText variant="title">{ORDER_STATUS[order.status].producerText}</AppText>
        </View>
      </Card>
      {error ? <InlineMessage tone="error" text={error} /> : null}

      <SectionHeader title="Consumidor" />
      <Card variant="outlined">
        <View style={{ gap: spacing[2] }}>
          <AppText variant="label">{order.consumerName}</AppText>
          {consumer?.phone ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[1] }}>
              <Icon name="phone" size="xs" color={colors.text.secondary} />
              <AppText variant="bodySmall" color={colors.text.secondary}>{consumer.phone}</AppText>
            </View>
          ) : null}
        </View>
      </Card>

      <SectionHeader title="Productos" />
      <OrderItems order={order} />

      <SectionHeader title="Entrega" />
      <Card variant="outlined">
        <View style={{ gap: spacing[2] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
            <Icon name={method.icon} size="sm" color={colors.text.link} />
            <AppText variant="label">{method.label}</AppText>
          </View>
          {order.deliveryAddress ? <AppText color={colors.text.secondary}>{order.deliveryAddress}</AppText> : null}
          {order.notes ? <AppText variant="bodySmall" color={colors.text.secondary}>Nota del consumidor: {order.notes}</AppText> : null}
        </View>
      </Card>

      {order.rating ? (
        <>
          <SectionHeader title="Calificación del consumidor" />
          <Card variant="outlined">
            <View style={{ gap: spacing[2] }}>
              <RatingStars value={order.rating.stars} />
              {order.rating.comment ? <AppText color={colors.text.secondary}>{order.rating.comment}</AppText> : null}
            </View>
          </Card>
        </>
      ) : null}

      <SectionHeader title="Seguimiento" />
      <OrderTimeline order={order} />
    </ScreenContainer>
  );
}
