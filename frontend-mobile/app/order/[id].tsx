import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppText, Button, Card, EmptyState, Icon, InlineMessage, OrderItems, OrderTimeline, RatingStars, ScreenContainer, ScreenHeader, SectionHeader, StatusBadge, TextField } from '@/components';
import { DELIVERY_METHODS, ORDER_STATUS } from '@/constants/catalog';
import { useApp } from '@/store/AppStore';
import { colors, spacing } from '@/theme';
import { confirmAction } from '@/utils/confirm';
import { formatDate } from '@/utils/format';
import { goBack } from '@/utils/navigation';

/** Detalle y seguimiento de un pedido, visto por el consumidor. */
export default function ConsumerOrderDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db, user, cancelOrder, rateOrder } = useApp();
  const [error, setError] = useState('');
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const order = db.orders.find((o) => o.id === id && o.consumerId === user?.id);

  if (!order) {
    return (
      <ScreenContainer header={<ScreenHeader title="Pedido" onBack={() => goBack(router)} />}>
        <EmptyState emoji="📦" title="Pedido no encontrado" message="Revisa tu historial de pedidos." actionLabel="Ir a mis pedidos" onAction={() => router.replace('/orders')} />
      </ScreenContainer>
    );
  }
  const producer = db.producers.find((p) => p.id === order.producerId);
  const method = DELIVERY_METHODS[order.deliveryMethod];

  return (
    <ScreenContainer
      header={<ScreenHeader title={`Pedido ${order.number}`} subtitle={formatDate(order.createdAt)} onBack={() => goBack(router)} />}
      footer={
        order.status === 'pending' ? (
          <Button
            label="Cancelar pedido"
            variant="danger"
            fullWidth
            onPress={() =>
              confirmAction('¿Cancelar este pedido?', 'El productor aún no lo acepta, por lo que puedes cancelarlo sin problema.', 'Sí, cancelar', async () => {
                const r = await cancelOrder(order.id);
                if (!r.ok) setError(r.error);
              }, true)
            }
          />
        ) : undefined
      }
    >
      <Card variant={order.status === 'rejected' || order.status === 'cancelled' ? 'outlined' : 'tint'}>
        <View style={{ gap: spacing[2] }}>
          <StatusBadge status={order.status} />
          <AppText variant="title">{ORDER_STATUS[order.status].consumerText}</AppText>
        </View>
      </Card>
      {error ? <InlineMessage tone="error" text={error} /> : null}

      {order.status === 'delivered' ? (
        <Card variant="outlined">
          <View style={{ gap: spacing[3] }}>
            {order.rating ? (
              <>
                <AppText variant="label">Tu calificación</AppText>
                <RatingStars value={order.rating.stars} />
                {order.rating.comment ? <AppText color={colors.text.secondary}>{order.rating.comment}</AppText> : null}
              </>
            ) : (
              <>
                <AppText variant="label">¿Cómo estuvo tu pedido?</AppText>
                <RatingStars value={stars} onChange={setStars} size="lg" />
                {stars === 0 ? <AppText variant="bodySmall" color={colors.text.secondary}>Toca las estrellas para calificar (de 1 a 5).</AppText> : null}
                <TextField label="Comentario (opcional)" value={comment} onChangeText={setComment} multiline maxLength={300} placeholder="Cuéntale al productor qué te pareció" />
                <Button
                  label="Enviar calificación"
                  disabled={stars === 0}
                  loading={busy}
                  fullWidth
                  onPress={async () => {
                    setBusy(true);
                    const r = await rateOrder(order.id, stars, comment);
                    setBusy(false);
                    setError(r.ok ? '' : r.error);
                  }}
                />
              </>
            )}
          </View>
        </Card>
      ) : null}

      <SectionHeader title="Seguimiento" />
      <OrderTimeline order={order} />

      <SectionHeader title="Productos" />
      <OrderItems order={order} />

      <SectionHeader title="Entrega" />
      <Card variant="outlined">
        <View style={{ gap: spacing[3] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
            <Icon name={method.icon} size="sm" color={colors.text.link} />
            <AppText variant="label">{method.label}</AppText>
          </View>
          {order.deliveryAddress ? <AppText color={colors.text.secondary}>{order.deliveryAddress}</AppText> : null}
          {order.notes ? <AppText variant="bodySmall" color={colors.text.secondary}>Nota: {order.notes}</AppText> : null}
          <AppText variant="bodySmall" color={colors.text.muted}>Pago al recibir (efectivo).</AppText>
        </View>
      </Card>

      {producer ? (
        <Card variant="outlined" onPress={() => router.push(`/productor/${producer.id}`)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[3] }}>
            <AppText variant="h2">{producer.emoji}</AppText>
            <View style={{ flex: 1 }}>
              <AppText variant="label">{producer.farmName}</AppText>
              {producer.phone ? <AppText variant="caption" color={colors.text.secondary}>Contacto: {producer.phone}</AppText> : null}
            </View>
            <Icon name="next" size="sm" />
          </View>
        </Card>
      ) : null}
    </ScreenContainer>
  );
}
