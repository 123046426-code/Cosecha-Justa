import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { Chip, EmptyState, OrderCard, ScreenContainer, ScreenHeader } from '@/components';
import { ordersForProducer } from '@/domain/selectors';
import { useApp } from '@/store/AppStore';
import { spacing } from '@/theme';
import type { OrderStatus } from '@/types';

const GROUPS: { id: string; label: string; statuses: OrderStatus[] }[] = [
  { id: 'new', label: 'Nuevos', statuses: ['pending'] },
  { id: 'active', label: 'En curso', statuses: ['accepted', 'preparing', 'ready'] },
  { id: 'done', label: 'Finalizados', statuses: ['delivered', 'rejected', 'cancelled'] },
];

export default function ReceivedOrders() {
  const router = useRouter();
  const { db, producer } = useApp();
  const [group, setGroup] = useState('new');
  if (!producer) return null;

  const all = ordersForProducer(db, producer.id);
  const current = GROUPS.find((g) => g.id === group) ?? GROUPS[0];
  const list = all.filter((o) => current.statuses.includes(o.status));
  const count = (g: (typeof GROUPS)[number]) => all.filter((o) => g.statuses.includes(o.status)).length;

  return (
    <ScreenContainer inTabs header={<ScreenHeader title="Pedidos recibidos" subtitle="Acepta, prepara y entrega" />}>
      <View style={{ flexDirection: 'row', gap: spacing[2], flexWrap: 'wrap' }}>
        {GROUPS.map((g) => (
          <Chip key={g.id} label={`${g.label} (${count(g)})`} selected={group === g.id} onPress={() => setGroup(g.id)} />
        ))}
      </View>
      {list.length === 0 ? (
        <EmptyState emoji="📭" title="No hay pedidos aquí" message="Cuando un consumidor te haga un pedido, aparecerá en esta lista." />
      ) : (
        list.map((o) => <OrderCard key={o.id} order={o} perspective="producer" onPress={() => router.push(`/producer-order/${o.id}`)} />)
      )}
    </ScreenContainer>
  );
}
