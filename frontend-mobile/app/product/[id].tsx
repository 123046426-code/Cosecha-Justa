import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppText, AvailabilityBadge, Badge, Button, Card, EmptyState, Icon, InlineMessage, PriceTag, ProductVisual, QuantityStepper, ScreenContainer, ScreenHeader, SectionHeader } from '@/components';
import { getCategory, getUnit, unitName } from '@/constants/catalog';
import { similarProducts } from '@/domain/selectors';
import { useApp } from '@/store/AppStore';
import { colors, radius, spacing } from '@/theme';
import { formatMoney, round2 } from '@/utils/format';
import { goBack } from '@/utils/navigation';

export default function ProductDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db, cartLines, setCartQuantity } = useApp();
  const product = db.products.find((p) => p.id === id);
  const inCart = cartLines.find((l) => l.product.id === id)?.line.quantity ?? 0;
  const step = product ? getUnit(product.unit).step : 1;
  const [qty, setQty] = useState(inCart > 0 ? inCart : step);
  const [added, setAdded] = useState(false);

  if (!product) {
    return (
      <ScreenContainer header={<ScreenHeader title="Producto" onBack={() => goBack(router)} />}>
        <EmptyState emoji="🔍" title="Producto no encontrado" message="Puede que ya no esté publicado." actionLabel="Ir al catálogo" onAction={() => router.replace('/catalog')} />
      </ScreenContainer>
    );
  }

  const producer = db.producers.find((p) => p.id === product.producerId);
  const sold = product.stock <= 0 || product.status !== 'published';
  const similar = similarProducts(db, product);
  const compare = [product, ...similar].sort((a, b) => a.price - b.price);
  const cheapest = compare[0].price;
  const canCompare = similar.length > 0;

  const add = () => {
    setCartQuantity(product.id, qty);
    setAdded(true);
  };

  return (
    <ScreenContainer
      header={<ScreenHeader title="Detalle del producto" onBack={() => goBack(router)} />}
      footer={
        sold ? (
          <InlineMessage tone="warning" text="Este producto no está disponible por ahora." />
        ) : (
          <View style={styles.footer}>
            <QuantityStepper value={qty} step={step} min={step} max={product.stock} unit={unitName(product.unit, qty)} onChange={(q) => { setQty(q); setAdded(false); }} />
            <Button label={inCart > 0 ? `Actualizar · ${formatMoney(round2(product.price * qty))}` : `Agregar · ${formatMoney(round2(product.price * qty))}`} onPress={add} style={{ flex: 1 }} />
          </View>
        )
      }
    >
      <ProductVisual product={product} size={180} fill />
      <View style={{ gap: spacing[2] }}>
        <AppText variant="overline" color={colors.text.accent}>{getCategory(product.category).label}</AppText>
        <AppText variant="h1">{product.name}</AppText>
        <PriceTag price={product.price} unit={product.unit} />
        <View style={{ flexDirection: 'row', gap: spacing[2], flexWrap: 'wrap' }}>
          <AvailabilityBadge product={product} />
          {product.presentation ? <Badge label={product.presentation} icon="tag" /> : null}
        </View>
      </View>
      {added ? (
        <View style={{ gap: spacing[2] }}>
          <InlineMessage tone="success" text="Agregado a tu carrito." />
          <Button label="Ver carrito" variant="secondary" icon="cart" fullWidth onPress={() => router.push('/cart')} />
        </View>
      ) : null}
      {product.description ? <AppText color={colors.text.secondary}>{product.description}</AppText> : null}

      {producer ? (
        <Card variant="outlined" onPress={() => router.push(`/productor/${producer.id}`)} accessibilityLabel={`Ver productor ${producer.farmName}`}>
          <View style={styles.producer}>
            <View style={styles.avatar}><AppText variant="h2">{producer.emoji}</AppText></View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="caption" color={colors.text.muted}>Producido por</AppText>
              <AppText variant="label">{producer.farmName}</AppText>
              <AppText variant="caption" color={colors.text.secondary}>{producer.location}</AppText>
            </View>
            <Icon name="next" size="sm" />
          </View>
        </Card>
      ) : null}

      <SectionHeader title="Compara precios" />
      {canCompare ? (
        <Card variant="outlined">
          {compare.map((p, i) => {
            const farm = db.producers.find((x) => x.id === p.producerId)?.farmName ?? '';
            const isThis = p.id === product.id;
            return (
              <Pressable key={p.id} disabled={isThis} onPress={() => router.push(`/product/${p.id}`)} accessibilityRole="button" style={[styles.cmp, i > 0 ? styles.cmpBorder : null]}>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="label" numberOfLines={1}>{p.name}{isThis ? ' (este producto)' : ''}</AppText>
                  <AppText variant="caption" color={colors.text.secondary} numberOfLines={1}>{farm}</AppText>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <PriceTag price={p.price} unit={p.unit} small />
                  {p.price === cheapest && compare.some((c) => c.price > cheapest) ? <Badge label="Precio más bajo" tone="success" /> : null}
                </View>
              </Pressable>
            );
          })}
        </Card>
      ) : (
        <InlineMessage tone="info" text="Todavía no hay productos parecidos de otros productores para comparar." />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  footer: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  producer: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  avatar: { width: 48, height: 48, borderRadius: radius.pill, backgroundColor: colors.surface.tint, alignItems: 'center', justifyContent: 'center' },
  cmp: { flexDirection: 'row', alignItems: 'center', gap: spacing[3], paddingVertical: spacing[3] },
  cmpBorder: { borderTopWidth: 1, borderTopColor: colors.border.default },
});
