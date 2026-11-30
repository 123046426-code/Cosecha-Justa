import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppText, Button, Card, Icon, ScreenContainer } from '@/components';
import type { IconName } from '@/theme/icons';
import { brand, colors, radius, spacing } from '@/theme';

const points: { icon: IconName; title: string; text: string }[] = [
  { icon: 'people', title: 'Directo con el productor', text: 'Compra sin intermediarios y conoce a quien produce tus alimentos.' },
  { icon: 'tag', title: 'Precios claros', text: 'Cada producto muestra su precio por kilo, litro o pieza. Compáralos fácilmente.' },
  { icon: 'leaf', title: 'Productos locales', text: 'Carne, leche y derivados, huevos, frutas, verduras y cereales de tu región.' },
];

export default function Welcome() {
  const router = useRouter();
  return (
    <ScreenContainer
      footer={
        <>
          <Button label="Crear cuenta" size="lg" fullWidth onPress={() => router.push('/register')} />
          <Button label="Ya tengo cuenta" variant="secondary" size="lg" fullWidth onPress={() => router.push('/login')} />
        </>
      }
    >
      <View style={styles.hero}>
        <AppText variant="display" style={{ fontSize: 44, lineHeight: 52 }}>🌾</AppText>
        <AppText variant="display" color={colors.text.onBrand}>COSECHA JUSTA</AppText>
        <AppText variant="overline" color={brand.gold}>Agricultura consciente y equitativa</AppText>
        <AppText color={colors.text.onBrand} style={{ marginTop: spacing[2] }}>
          Una plataforma que une a pequeños productores locales con consumidores, con precios transparentes y acceso justo al mercado.
        </AppText>
      </View>
      {points.map((p) => (
        <Card key={p.title} variant="outlined">
          <View style={styles.point}>
            <View style={styles.pointIcon}>
              <Icon name={p.icon} size="md" color={colors.text.link} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="label">{p.title}</AppText>
              <AppText variant="bodySmall" color={colors.text.secondary}>{p.text}</AppText>
            </View>
          </View>
        </Card>
      ))}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.surface.brand, borderRadius: radius.xl, padding: spacing[6], gap: spacing[2] },
  point: { flexDirection: 'row', gap: spacing[3], alignItems: 'center' },
  pointIcon: { width: 44, height: 44, borderRadius: radius.pill, backgroundColor: colors.surface.tint, alignItems: 'center', justifyContent: 'center' },
});
