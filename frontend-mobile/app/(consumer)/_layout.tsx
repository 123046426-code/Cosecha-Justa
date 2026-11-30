import type { ColorValue } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import { Icon } from '@/components';
import { useApp } from '@/store/AppStore';
import { colors, fontFamily } from '@/theme';
import type { IconName } from '@/theme/icons';

const tab = (title: string, icon: IconName, active: IconName) => ({
  title,
  tabBarIcon: ({ color, focused }: { color: ColorValue; focused: boolean }) => <Icon name={focused ? active : icon} color={String(color)} />,
});

export default function ConsumerLayout() {
  const { user, cartCount } = useApp();
  if (!user) return <Redirect href="/welcome" />;
  if (user.role !== 'consumer') return <Redirect href="/" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.action.primary.background,
        tabBarInactiveTintColor: colors.text.muted,
        tabBarLabelStyle: { fontFamily: fontFamily.bodySemiBold, fontSize: 12 },
        tabBarStyle: { backgroundColor: colors.surface.default, borderTopColor: colors.border.default },
      }}
    >
      <Tabs.Screen name="home" options={tab('Inicio', 'home', 'homeFilled')} />
      <Tabs.Screen name="catalog" options={tab('Catálogo', 'catalog', 'catalogFilled')} />
      <Tabs.Screen
        name="cart"
        options={{ ...tab('Carrito', 'cart', 'cartFilled'), tabBarBadge: cartCount > 0 ? cartCount : undefined }}
      />
      <Tabs.Screen name="orders" options={tab('Pedidos', 'orders', 'ordersFilled')} />
      <Tabs.Screen name="profile" options={tab('Perfil', 'profile', 'profileFilled')} />
    </Tabs>
  );
}
