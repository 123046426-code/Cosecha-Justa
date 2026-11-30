import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Chip, EmptyState, InlineMessage, OrderCard, ScreenContainer, ScreenHeader } from '@/components';
import { ACTIVE_STATUSES } from '@/constants/catalog';
import { ordersForConsumer } from '@/domain/selectors';
import { useApp } from '@/store/AppStore';
import { spacing } from '@/theme';

export default function Orders() {
  const router = useRouter();
  const { placed } = useLocalSearchParams<{ placed?: string }>();
  const { db, user } = useApp();
  const [tab, setTab] = useState<'active' | 'past'>('active');
  if (!user) return null;

  const all = ordersForConsumer(db, user.id);
  const list = all.filter((o) => ACTIVE_STATUSES.includes(o.status) === (tab === 'active'));

  return (
    <ScreenContainer inTabs header={<ScreenHeader title="Mis pedidos" subtitle="Seguimiento e historial" />}>
      {placed ? (
        <InlineMessage tone="success" text={Number(placed) > 1 ? `¡Listo! Enviamos ${placed} pedidos, uno por cada productor.` : '¡Listo! Tu pedido fue enviado al productor.'} />
      ) : null}
      <View style={{ flexDirection: 'row', gap: spacing[2] }}>
        <Chip label="En curso" selected={tab === 'active'} onPress={() => setTab('active')} />
        <Chip label="Historial" selected={tab === 'past'} onPress={() => setTab('past')} />
      </View>
      {list.length === 0 ? (
        <EmptyState
          emoji={tab === 'active' ? '📦' : '🗂️'}
          title={tab === 'active' ? 'No tienes pedidos en curso' : 'Aún no tienes historial'}
          message="Cuando hagas un pedido, aquí podrás darle seguimiento."
          actionLabel="Ver catálogo"
          onAction={() => router.push('/catalog')}
        />
      ) : (
        list.map((o) => <OrderCard key={o.id} order={o} perspective="consumer" onPress={() => router.push(`/order/${o.id}`)} />)
      )}
    </ScreenContainer>
  );
}
