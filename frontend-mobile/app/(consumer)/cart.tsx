import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppText, Button, Card, EmptyState, Icon, InlineMessage, PriceTag, ProductVisual, QuantityStepper, ScreenContainer, ScreenHeader } from '@/components';
import { getUnit, unitName } from '@/constants/catalog';
import { useApp } from '@/store/AppStore';
import { colors, spacing } from '@/theme';
import { formatMoney } from '@/utils/format';

export default function Cart() {
  const router = useRouter();
  const { cartLines, cartTotal, setCartQuantity, fixCart } = useApp();

  if (cartLines.length === 0) {
    return (
      <ScreenContainer inTabs header={<ScreenHeader title="Carrito" />}>
        <EmptyState emoji="🧺" title="Tu carrito está vacío" message="Agrega productos locales desde el catálogo." actionLabel="Ver catálogo" onAction={() => router.push('/catalog')} />
      </ScreenContainer>
    );
  }

  const producers = [...new Map(cartLines.map((d) => [d.producer.id, d.producer])).values()];
  const hasProblems = cartLines.some((d) => d.problem);

  return (
    <ScreenContainer
      inTabs
      header={<ScreenHeader title="Carrito" subtitle={`${cartLines.length} ${cartLines.length === 1 ? 'producto' : 'productos'}`} />}
      footer={
        <>
          <View style={styles.totalRow}>
            <AppText variant="title">Total</AppText>
            <AppText variant="price" color={colors.text.link}>{formatMoney(cartTotal)}</AppText>
          </View>
          <Button label="Continuar con el pedido" size="lg" fullWidth disabled={hasProblems} onPress={() => router.push('/checkout')} />
        </>
      }
    >
      {hasProblems ? (
        <View style={{ gap: spacing[2] }}>
          <InlineMessage tone="warning" text="Algunos productos cambiaron su disponibilidad. Corrige tu carrito para continuar." />
          <Button label="Corregir carrito" variant="secondary" fullWidth onPress={fixCart} />
        </View>
      ) : null}
      {producers.map((producer) => (
        <Card key={producer.id}>
          <Pressable onPress={() => router.push(`/productor/${producer.id}`)} accessibilityRole="button" style={styles.producerRow}>
            <AppText variant="h3">{producer.emoji}</AppText>
            <AppText variant="label" style={{ flex: 1 }}>{producer.farmName}</AppText>
            <Icon name="next" size="sm" />
          </Pressable>
          {cartLines.filter((d) => d.producer.id === producer.id).map((d) => (
            <View key={d.product.id} style={styles.line}>
              <View style={styles.lineTop}>
                <ProductVisual product={d.product} size={56} />
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="label" numberOfLines={2}>{d.product.name}</AppText>
                  <PriceTag price={d.product.price} unit={d.product.unit} small />
                </View>
                <Pressable onPress={() => setCartQuantity(d.product.id, 0)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Quitar ${d.product.name}`}>
                  <Icon name="trash" size="md" color={colors.feedback.error.foreground} />
                </Pressable>
              </View>
              {d.problem ? (
                <InlineMessage tone="warning" text={d.problem === 'unavailable' ? 'Este producto ya no está disponible.' : `Solo quedan ${d.product.stock} ${unitName(d.product.unit, d.product.stock)}.`} />
              ) : null}
              <View style={styles.lineBottom}>
                <QuantityStepper
                  size="sm"
                  value={d.line.quantity}
                  step={getUnit(d.product.unit).step}
                  max={d.product.stock}
                  unit={unitName(d.product.unit, d.line.quantity)}
                  onChange={(q) => setCartQuantity(d.product.id, q)}
                />
                <AppText variant="priceSmall">{formatMoney(d.subtotal)}</AppText>
              </View>
            </View>
          ))}
        </Card>
      ))}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  totalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  producerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], paddingBottom: spacing[3], borderBottomWidth: 1, borderBottomColor: colors.border.default },
  line: { gap: spacing[2], paddingTop: spacing[3] },
  lineTop: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  lineBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
