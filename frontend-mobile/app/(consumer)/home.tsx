import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppText, Card, Icon, ProducerCard, ProductCard, ScreenContainer, SearchField, SectionHeader } from '@/components';
import { ACTIVE_STATUSES, CATEGORIES } from '@/constants/catalog';
import { ordersForConsumer, searchProducts } from '@/domain/selectors';
import { useApp } from '@/store/AppStore';
import { colors, layout, radius, spacing } from '@/theme';

export default function Home() {
  const router = useRouter();
  const { db, user } = useApp();
  const [q, setQ] = useState('');
  if (!user) return null;

  const featured = searchProducts(db, { sort: 'recent', onlyAvailable: true }).slice(0, 8);
  const meat = searchProducts(db, { category: 'carne', onlyAvailable: true }).slice(0, 6);
  const active = ordersForConsumer(db, user.id).filter((o) => ACTIVE_STATUSES.includes(o.status)).length;
  const producerName = (id: string) => db.producers.find((p) => p.id === id)?.farmName ?? '';
  const count = (id: string) => db.products.filter((p) => p.producerId === id && p.status === 'published').length;
  const bleed = { marginHorizontal: -layout.screenPaddingX };
  const rail = { paddingHorizontal: layout.screenPaddingX, gap: spacing[3] };

  return (
    <ScreenContainer inTabs>
      <View style={{ gap: 2 }}>
        <AppText variant="h1">Hola, {user.name.split(' ')[0]}</AppText>
        <AppText color={colors.text.secondary}>¿Qué productos locales necesitas hoy?</AppText>
      </View>
      <SearchField value={q} onChangeText={setQ} onSubmit={() => router.push({ pathname: '/catalog', params: { q } })} />

      {active > 0 ? (
        <Card variant="tint" onPress={() => router.push('/orders')}>
          <View style={styles.banner}>
            <Icon name="orders" color={colors.text.link} />
            <AppText variant="label" style={{ flex: 1 }}>Tienes {active} {active === 1 ? 'pedido en curso' : 'pedidos en curso'}</AppText>
            <Icon name="next" size="sm" color={colors.text.link} />
          </View>
        </Card>
      ) : null}

      <View style={{ gap: spacing[3] }}>
        <SectionHeader title="Categorías" actionLabel="Ver todo" onAction={() => router.push('/catalog')} />
        <View style={styles.grid}>
          {CATEGORIES.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => router.push({ pathname: '/catalog', params: { category: c.id } })}
              accessibilityRole="button"
              accessibilityLabel={c.label}
              style={({ pressed }) => [styles.cat, { backgroundColor: c.tint }, pressed ? { opacity: 0.8 } : null]}
            >
              <AppText variant="h2">{c.emoji}</AppText>
              <AppText variant="label" numberOfLines={2}>{c.label}</AppText>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={{ gap: spacing[3] }}>
        <SectionHeader title="Carne de rancho" actionLabel="Ver más" onAction={() => router.push({ pathname: '/catalog', params: { category: 'carne' } })} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bleed} contentContainerStyle={rail}>
          {meat.map((p) => (
            <ProductCard key={p.id} layout="compact" product={p} producerName={producerName(p.producerId)} onPress={() => router.push(`/product/${p.id}`)} />
          ))}
        </ScrollView>
      </View>

      <View style={{ gap: spacing[3] }}>
        <SectionHeader title="Recién publicados" actionLabel="Ver catálogo" onAction={() => router.push('/catalog')} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bleed} contentContainerStyle={rail}>
          {featured.map((p) => (
            <ProductCard key={p.id} layout="compact" product={p} producerName={producerName(p.producerId)} onPress={() => router.push(`/product/${p.id}`)} />
          ))}
        </ScrollView>
      </View>

      <View style={{ gap: spacing[3] }}>
        <SectionHeader title="Productores locales" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={bleed} contentContainerStyle={rail}>
          {db.producers.map((p) => (
            <ProducerCard key={p.id} width={260} producer={p} productCount={count(p.id)} onPress={() => router.push(`/productor/${p.id}`)} />
          ))}
        </ScrollView>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3] },
  cat: { width: '47.5%', minHeight: 88, borderRadius: radius.lg, padding: spacing[3], justifyContent: 'space-between' },
});
