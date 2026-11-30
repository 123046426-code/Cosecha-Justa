import type { ColorValue } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import { Icon } from '@/components';
import { ordersForProducer } from '@/domain/selectors';
import { useApp } from '@/store/AppStore';
import { colors, fontFamily } from '@/theme';
import type { IconName } from '@/theme/icons';

const tab = (title: string, icon: IconName, active: IconName) => ({
  title,
  tabBarIcon: ({ color, focused }: { color: ColorValue; focused: boolean }) => <Icon name={focused ? active : icon} color={String(color)} />,
});

export default function ProducerLayout() {
  const { user, producer, db } = useApp();
  if (!user) return <Redirect href="/welcome" />;
  if (user.role !== 'producer' || !producer) return <Redirect href="/" />;
  const pending = ordersForProducer(db, producer.id).filter((o) => o.status === 'pending').length;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        tabBarActiveTintColor: colors.action.primary.background,
        tabBarInactiveTintColor: colors.text.muted,
        tabBarLabelStyle: { fontFamily: fontFamily.bodySemiBold, fontSize: 12 },
        tabBarStyle: { backgroundColor: colors.surface.default, borderTopColor: colors.border.default },
      }}
    >
      <Tabs.Screen name="dashboard" options={tab('Resumen', 'dashboard', 'dashboardFilled')} />
      <Tabs.Screen name="my-products" options={tab('Mis productos', 'products', 'productsFilled')} />
      <Tabs.Screen name="received-orders" options={{ ...tab('Pedidos', 'orders', 'ordersFilled'), tabBarBadge: pending > 0 ? pending : undefined }} />
      <Tabs.Screen name="sales" options={tab('Ventas', 'sales', 'salesFilled')} />
      <Tabs.Screen name="producer-profile" options={tab('Mi perfil', 'store', 'storeFilled')} />
    </Tabs>
  );
}
