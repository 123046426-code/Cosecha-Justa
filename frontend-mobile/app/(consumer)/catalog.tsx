import { useEffect, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppText, Button, Card, Chip, EmptyState, ProductCard, ScreenContainer, ScreenHeader, SearchField, SelectField, SwitchRow } from '@/components';
import { CATEGORIES } from '@/constants/catalog';
import { searchProducts, type SortKey } from '@/domain/selectors';
import { useApp } from '@/store/AppStore';
import { colors, layout, spacing } from '@/theme';
import type { CategoryId } from '@/types';

const SORTS: { value: SortKey; label: string }[] = [
  { value: 'recent', label: 'Más recientes' },
  { value: 'priceAsc', label: 'Precio: menor a mayor' },
  { value: 'priceDesc', label: 'Precio: mayor a menor' },
  { value: 'name', label: 'Nombre (A–Z)' },
];

export default function Catalog() {
  const router = useRouter();
  const params = useLocalSearchParams<{ q?: string; category?: string; producer?: string }>();
  const { db, cartLines, setCartQuantity } = useApp();

  const [query, setQuery] = useState(params.q ?? '');
  const [category, setCategory] = useState<CategoryId | 'all'>((params.category as CategoryId) ?? 'all');
  const [producerId, setProducerId] = useState<string>(params.producer ?? 'all');
  const [sort, setSort] = useState<SortKey>('recent');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Si se llega desde Inicio con otra búsqueda o categoría, se actualizan los filtros.
  useEffect(() => {
    setQuery(params.q ?? '');
    setCategory((params.category as CategoryId) ?? 'all');
    setProducerId(params.producer ?? 'all');
  }, [params.q, params.category, params.producer]);

  const results = searchProducts(db, { query, category, producerId, onlyAvailable, sort });
  const producerName = (id: string) => db.producers.find((p) => p.id === id)?.farmName ?? '';
  const qtyOf = (id: string) => cartLines.find((l) => l.product.id === id)?.line.quantity ?? 0;
  const activeFilters = (producerId !== 'all' ? 1 : 0) + (onlyAvailable ? 1 : 0) + (sort !== 'recent' ? 1 : 0);
  const anyActive = activeFilters > 0 || category !== 'all' || query.length > 0;
  const clear = () => {
    setQuery(''); setCategory('all'); setProducerId('all'); setSort('recent'); setOnlyAvailable(false);
  };

  const controls = (
    <View style={{ gap: spacing[3] }}>
      <SearchField value={query} onChangeText={setQuery} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -layout.screenPaddingX }} contentContainerStyle={{ paddingHorizontal: layout.screenPaddingX, gap: spacing[2] }}>
        <Chip label="Todos" selected={category === 'all'} onPress={() => setCategory('all')} />
        {CATEGORIES.map((c) => (
          <Chip key={c.id} emoji={c.emoji} label={c.label} selected={category === c.id} onPress={() => setCategory(c.id)} />
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <AppText variant="bodySmall" color={colors.text.secondary}>{results.length} {results.length === 1 ? 'producto' : 'productos'}</AppText>
        <Button
          label={activeFilters ? `Filtros y orden (${activeFilters})` : 'Filtros y orden'}
          icon="filter"
          variant={showFilters ? 'primary' : 'secondary'}
          size="sm"
          onPress={() => setShowFilters((v) => !v)}
        />
      </View>
      {showFilters ? (
        <Card variant="outlined">
          <View style={{ gap: spacing[4] }}>
            <SelectField label="Ordenar por" value={sort} options={SORTS} onChange={setSort} />
            <SelectField
              label="Productor"
              value={producerId}
              options={[{ value: 'all', label: 'Todos los productores' }, ...db.producers.map((p) => ({ value: p.id, label: p.farmName }))]}
              onChange={setProducerId}
            />
            <SwitchRow label="Solo disponibles" description="Oculta los productos agotados." value={onlyAvailable} onValueChange={setOnlyAvailable} />
          </View>
        </Card>
      ) : null}
    </View>
  );

  return (
    <ScreenContainer inTabs scroll={false} header={<ScreenHeader title="Catálogo" subtitle="Compara precios de productos locales" />}>
      <FlatList
        data={results}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={controls}
        ListEmptyComponent={
          <EmptyState emoji="🔍" title="No encontramos productos" message="Prueba con otra palabra o quita algunos filtros." actionLabel={anyActive ? 'Quitar filtros' : undefined} onAction={clear} />
        }
        ItemSeparatorComponent={() => <View style={{ height: spacing[3] }} />}
        contentContainerStyle={{ padding: layout.screenPaddingX, gap: spacing[3], paddingBottom: spacing[10], width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' }}
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            producerName={producerName(item.producerId)}
            onPress={() => router.push(`/product/${item.id}`)}
            cartQty={qtyOf(item.id)}
            onChangeQty={(q) => setCartQuantity(item.id, q)}
          />
        )}
      />
    </ScreenContainer>
  );
}
