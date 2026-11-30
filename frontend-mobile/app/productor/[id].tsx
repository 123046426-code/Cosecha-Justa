import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppText, Badge, Card, EmptyState, Icon, ProductCard, RatingStars, ScreenContainer, ScreenHeader, SectionHeader } from '@/components';
import { DELIVERY_METHODS } from '@/constants/catalog';
import { producerRating, searchProducts } from '@/domain/selectors';
import { useApp } from '@/store/AppStore';
import { colors, radius, spacing } from '@/theme';
import { goBack } from '@/utils/navigation';

/** Perfil público del productor, tal como lo ve el consumidor. */
export default function ProducerPublicProfile() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db, user, cartLines, setCartQuantity } = useApp();
  const producer = db.producers.find((p) => p.id === id);

  if (!producer) {
    return (
      <ScreenContainer header={<ScreenHeader title="Productor" onBack={() => goBack(router)} />}>
        <EmptyState emoji="🧑‍🌾" title="Productor no encontrado" message="Revisa el catálogo para ver otros productores." />
      </ScreenContainer>
    );
  }
  const items = searchProducts(db, { producerId: producer.id, sort: 'name' });
  const rating = producerRating(db, producer.id);
  const canBuy = user?.role === 'consumer';
  const qtyOf = (pid: string) => cartLines.find((l) => l.product.id === pid)?.line.quantity ?? 0;

  return (
    <ScreenContainer header={<ScreenHeader title="Productor" onBack={() => goBack(router)} />}>
      <Card variant="tint" padding={5}>
        <View style={{ gap: spacing[3] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[3] }}>
            <View style={{ width: 64, height: 64, borderRadius: radius.pill, backgroundColor: colors.surface.default, alignItems: 'center', justifyContent: 'center' }}>
              <AppText variant="display">{producer.emoji}</AppText>
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="h2">{producer.farmName}</AppText>
              <AppText color={colors.text.secondary}>{producer.ownerName}</AppText>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[1] }}>
            <Icon name="location" size="sm" color={colors.text.link} />
            <AppText variant="label">{producer.location}</AppText>
          </View>
          {producer.phone ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[1] }}>
              <Icon name="phone" size="sm" color={colors.text.link} />
              <AppText variant="label">{producer.phone}</AppText>
            </View>
          ) : null}
          {rating ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
              <RatingStars value={Math.round(rating.average)} />
              <AppText variant="caption" color={colors.text.secondary}>{rating.average} · {rating.count} {rating.count === 1 ? 'calificación' : 'calificaciones'}</AppText>
            </View>
          ) : null}
          {producer.description ? <AppText color={colors.text.secondary}>{producer.description}</AppText> : null}
          <View style={{ flexDirection: 'row', gap: spacing[2], flexWrap: 'wrap' }}>
            {producer.deliveryOptions.map((o) => (
              <Badge key={o} label={o === 'pickup' ? 'Recoger con el productor' : 'Entrega a domicilio'} icon={DELIVERY_METHODS[o].icon} tone="success" />
            ))}
          </View>
        </View>
      </Card>

      <SectionHeader title={`Productos publicados (${items.length})`} />
      {items.length === 0 ? (
        <EmptyState emoji="🧺" title="Sin productos publicados" message="Este productor aún no tiene productos disponibles." />
      ) : (
        items.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            producerName={producer.farmName}
            onPress={() => router.push(`/product/${p.id}`)}
            cartQty={qtyOf(p.id)}
            onChangeQty={canBuy ? (q) => setCartQuantity(p.id, q) : undefined}
          />
        ))
      )}
    </ScreenContainer>
  );
}
