import { StyleSheet, View } from 'react-native';
import { getCategory, getUnit } from '../../constants/catalog';
import { colors, spacing } from '../../theme';
import type { Product } from '../../types';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { QuantityStepper } from '../ui/QuantityStepper';
import { AvailabilityBadge, PriceTag, ProductVisual } from './ProductParts';

type Props = {
  product: Product;
  producerName: string;
  onPress: () => void;
  /** Cantidad actual en el carrito. Si se pasa `onChangeQty`, se muestra el control de carrito. */
  cartQty?: number;
  onChangeQty?: (qty: number) => void;
  layout?: 'row' | 'compact';
};

/** Tarjeta de producto del consumidor: fila (catálogo) o compacta (carruseles). */
export function ProductCard({ product, producerName, onPress, cartQty = 0, onChangeQty, layout = 'row' }: Props) {
  const soldOut = product.stock <= 0;
  const step = getUnit(product.unit).step;

  if (layout === 'compact') {
    return (
      <Card onPress={onPress} padding={3} style={styles.compact} accessibilityLabel={`${product.name}, ${producerName}`}>
        <ProductVisual product={product} size={96} fill />
        <View style={{ gap: 2, marginTop: spacing[2] }}>
          <AppText variant="label" numberOfLines={2}>{product.name}</AppText>
          <AppText variant="caption" color={colors.text.secondary} numberOfLines={1}>{producerName}</AppText>
          <PriceTag price={product.price} unit={product.unit} small />
          {soldOut ? <AvailabilityBadge product={product} /> : null}
        </View>
      </Card>
    );
  }

  return (
    <Card onPress={onPress} accessibilityLabel={`${product.name}, ${producerName}`}>
      <View style={styles.row}>
        <ProductVisual product={product} />
        <View style={styles.info}>
          <AppText variant="overline" color={colors.text.accent}>{getCategory(product.category).label}</AppText>
          <AppText variant="title" numberOfLines={2}>{product.name}</AppText>
          <AppText variant="caption" color={colors.text.secondary} numberOfLines={1}>{producerName}</AppText>
          <PriceTag price={product.price} unit={product.unit} small />
          {product.presentation ? <AppText variant="caption" color={colors.text.muted} numberOfLines={1}>{product.presentation}</AppText> : null}
        </View>
      </View>
      <View style={styles.footer}>
        <AvailabilityBadge product={product} />
        {onChangeQty && !soldOut ? (
          cartQty > 0 ? (
            <QuantityStepper size="sm" value={cartQty} step={step} min={0} max={product.stock} onChange={onChangeQty} />
          ) : (
            <Button label="Agregar" icon="add" size="sm" onPress={() => onChangeQty(Math.min(step, product.stock))} />
          )
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  compact: { width: 168 },
  row: { flexDirection: 'row', gap: spacing[3] },
  info: { flex: 1, gap: 2 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing[3], minHeight: 36 },
});
