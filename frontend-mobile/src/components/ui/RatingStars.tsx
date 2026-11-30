import { Pressable, StyleSheet, View } from 'react-native';
import { colors, spacing } from '../../theme';
import { AppText } from './AppText';

type Props = { value: number; onChange?: (v: number) => void; size?: 'sm' | 'lg' };

/** Calificación de 1 a 5 estrellas. Con `onChange` es editable; sin él, solo muestra. */
export function RatingStars({ value, onChange, size = 'sm' }: Props) {
  const fs = size === 'lg' ? 36 : 18;
  return (
    <View style={styles.row} accessibilityLabel={`${value} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const star = (
          <AppText style={{ fontSize: fs, lineHeight: fs * 1.25 }} color={n <= value ? colors.text.accent : colors.border.input}>
            {n <= value ? '★' : '☆'}
          </AppText>
        );
        return onChange ? (
          <Pressable key={n} onPress={() => onChange(n)} hitSlop={4} accessibilityRole="button" accessibilityLabel={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}>
            {star}
          </Pressable>
        ) : (
          <View key={n}>{star}</View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: spacing[1] } });
