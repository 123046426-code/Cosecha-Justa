import { View } from 'react-native';
import { colors, spacing } from '../../theme';
import type { Producer } from '../../types';
import { AppText } from '../ui/AppText';
import { Card } from '../ui/Card';
import { Icon } from '../ui/Icon';

/** Tarjeta de productor: nombre, ubicación y cuántos productos publica. */
export function ProducerCard({ producer, productCount, onPress, width }: { producer: Producer; productCount: number; onPress: () => void; width?: number }) {
  return (
    <Card onPress={onPress} style={width ? { width } : undefined} accessibilityLabel={`${producer.farmName}, ${producer.location}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[3] }}>
        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surface.tint, alignItems: 'center', justifyContent: 'center' }}>
          <AppText variant="h2">{producer.emoji}</AppText>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="label" numberOfLines={1}>{producer.farmName}</AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <Icon name="location" size="xs" color={colors.text.secondary} />
            <AppText variant="caption" color={colors.text.secondary} numberOfLines={1}>{producer.location}</AppText>
          </View>
          <AppText variant="caption" color={colors.text.muted}>{productCount} {productCount === 1 ? 'producto' : 'productos'}</AppText>
        </View>
      </View>
    </Card>
  );
}
