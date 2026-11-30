import { StyleSheet, View } from 'react-native';
import { getCategory, getUnit, unitName } from '../../constants/catalog';
import { colors, spacing } from '../../theme';
import type { Product } from '../../types';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { QuantityStepper } from '../ui/QuantityStepper';
import { AvailabilityBadge, PriceTag, ProductVisual } from './ProductParts';

type Props = {
  product: Product;
  onEdit: () => void;
  onToggleStatus: () => void;
  onStockChange: (stock: number) => void;
};

/** Tarjeta del productor: precio, existencias con control rápido, publicar/pausar y editar. */
export function ProductManageCard({ product, onEdit, onToggleStatus, onStockChange }: Props) {
  const paused = product.status === 'paused';
  const step = getUnit(product.unit).step;
  return (
    <Card style={paused ? { opacity: 0.92 } : undefined}>
      <View style={styles.row}>
        <ProductVisual product={product} size={72} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="overline" color={colors.text.accent}>{getCategory(product.category).label}</AppText>
          <AppText variant="title" numberOfLines={2}>{product.name}</AppText>
          <PriceTag price={product.price} unit={product.unit} small />
          <AvailabilityBadge product={product} />
        </View>
      </View>
      <View style={styles.stock}>
        <View>
          <AppText variant="label">Cantidad disponible</AppText>
          <AppText variant="caption" color={colors.text.muted}>en {unitName(product.unit, 2)}</AppText>
        </View>
        <QuantityStepper size="sm" value={product.stock} step={step} min={0} onChange={onStockChange} />
      </View>
      <View style={styles.actions}>
        <Button label="Editar" icon="edit" variant="secondary" size="sm" onPress={onEdit} style={{ flex: 1 }} />
        <Button
          label={paused ? 'Publicar' : 'Pausar'}
          icon={paused ? 'publish' : 'pause'}
          variant={paused ? 'primary' : 'tertiary'}
          size="sm"
          onPress={onToggleStatus}
          style={{ flex: 1 }}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing[3] },
  stock: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing[4], paddingTop: spacing[3], borderTopWidth: 1, borderTopColor: colors.border.default },
  actions: { flexDirection: 'row', gap: spacing[3], marginTop: spacing[3] },
});
