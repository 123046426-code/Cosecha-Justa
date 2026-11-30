import { StyleSheet, View } from 'react-native';
import { getCategory, getUnit, LOW_STOCK_THRESHOLD, productEmoji, unitName } from '../../constants/catalog';
import { colors, radius, spacing } from '../../theme';
import type { Product } from '../../types';
import { formatMoney, formatQty } from '../../utils/format';
import { AppText } from '../ui/AppText';
import { Badge } from '../ui/Badge';

/** Ilustración del producto: emoji sobre un fondo suave de la categoría. Preparado para fotos reales (fase posterior). */
export function ProductVisual({ product, size = 84, fill }: { product: Pick<Product, 'name' | 'category'>; size?: number; fill?: boolean }) {
  return (
    <View
      style={[
        styles.visual,
        fill ? { width: '100%', height: size } : { width: size, height: size },
        { backgroundColor: getCategory(product.category).tint },
      ]}
      accessibilityElementsHidden
    >
      <AppText style={{ fontSize: size * 0.5, lineHeight: size * 0.62 }}>{productEmoji(product.name, product.category)}</AppText>
    </View>
  );
}

/** Precio claro con su unidad de venta: "$185.00 / kg". */
export function PriceTag({ price, unit, small }: { price: number; unit: Product['unit']; small?: boolean }) {
  return (
    <View style={styles.price}>
      <AppText variant={small ? 'priceSmall' : 'price'} color={colors.text.link}>{formatMoney(price)}</AppText>
      <AppText variant="caption" color={colors.text.secondary}> / {getUnit(unit).singular}</AppText>
    </View>
  );
}

/** Disponibilidad: Agotado · Quedan N · Pausado. */
export function AvailabilityBadge({ product }: { product: Product }) {
  if (product.status === 'paused') return <Badge label="Pausado" tone="neutral" icon="pause" />;
  if (product.stock <= 0) return <Badge label="Agotado" tone="error" />;
  if (product.stock <= LOW_STOCK_THRESHOLD)
    return <Badge label={`Quedan ${formatQty(product.stock)} ${unitName(product.unit, product.stock)}`} tone="warning" />;
  return <Badge label="Disponible" tone="success" />;
}

const styles = StyleSheet.create({
  visual: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  price: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
});
