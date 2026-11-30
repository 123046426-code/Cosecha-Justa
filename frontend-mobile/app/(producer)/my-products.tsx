import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { Button, Chip, EmptyState, FadeInView, InlineMessage, ProductManageCard, ScreenContainer, ScreenHeader, useToast } from '@/components';
import { unitName } from '@/constants/catalog';
import { useApp } from '@/store/AppStore';
import { spacing } from '@/theme';

type Filter = 'all' | 'published' | 'paused';

export default function MyProducts() {
  const router = useRouter();
  const { db, producer, setProductStatus, setProductStock } = useApp();
  const [filter, setFilter] = useState<Filter>('all');
  const [error, setError] = useState('');
  const toast = useToast();
  if (!producer) return null;

  const mine = db.products.filter((p) => p.producerId === producer.id);
  const list = mine.filter((p) => filter === 'all' || p.status === filter).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const count = (s: Filter) => mine.filter((p) => s === 'all' || p.status === s).length;

  return (
    <ScreenContainer
      inTabs
      header={<ScreenHeader title="Mis productos" subtitle="Precios, existencias y publicación" right={<Button label="Nuevo" icon="add" size="sm" onPress={() => router.push('/product-form')} />} />}
    >
      <View style={{ flexDirection: 'row', gap: spacing[2], flexWrap: 'wrap' }}>
        <Chip label={`Todos (${count('all')})`} selected={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip label={`Publicados (${count('published')})`} selected={filter === 'published'} onPress={() => setFilter('published')} />
        <Chip label={`Pausados (${count('paused')})`} selected={filter === 'paused'} onPress={() => setFilter('paused')} />
      </View>
      {error ? <InlineMessage tone="error" text={error} /> : null}
      {list.length === 0 ? (
        <EmptyState emoji="🧺" title={mine.length === 0 ? 'Aún no tienes productos' : 'No hay productos en este filtro'} message="Registra tu primer producto para que los consumidores lo vean." actionLabel="Registrar producto" onAction={() => router.push('/product-form')} />
      ) : (
        list.map((p, i) => (
          <FadeInView key={p.id} index={i}>
          <ProductManageCard
            product={p}
            onEdit={() => router.push({ pathname: '/product-form', params: { id: p.id } })}
            onToggleStatus={async () => {
              const next = p.status === 'published' ? 'paused' : 'published';
              const r = await setProductStatus(p.id, next);
              setError(r.ok ? '' : r.error);
              if (r.ok) toast.success(next === 'published' ? `"${p.name}" publicado. Ya lo ven los consumidores.` : `"${p.name}" pausado. Ya no se muestra en el catálogo.`);
              else toast.error(`No se pudo actualizar: ${r.error}`);
            }}
            onStockChange={async (stock) => {
              const r = await setProductStock(p.id, stock);
              setError(r.ok ? '' : r.error);
              if (r.ok) toast.success(`Existencias de "${p.name}" actualizadas: ${stock} ${unitName(p.unit, stock)}.`);
              else toast.error(`No se pudo actualizar: ${r.error}`);
            }}
          />
          </FadeInView>
        ))
      )}
    </ScreenContainer>
  );
}
