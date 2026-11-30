import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';

import { AppText, Button, Card, FadeInView, Icon, ScreenContainer, ScreenHeader } from '@/components';
import { useApp } from '@/store/AppStore';
import { colors, radius, spacing } from '@/theme';
import type { IconName } from '@/theme/icons';
import { goBack } from '@/utils/navigation';

interface Guide {
  id: string;
  icon: IconName;
  title: string;
  summary: string;
  steps: string[];
  tip?: string;
  action?: { label: string; href: '/product-form' | '/my-products' | '/received-orders' | '/sales' };
}

const GUIDES: Guide[] = [
  {
    id: 'register',
    icon: 'add',
    title: 'Cómo registrar un producto',
    summary: 'Agrega lo que vendes para que los consumidores lo vean.',
    steps: [
      'Toca "Registrar un producto" en Resumen, o "Nuevo" en Mis productos.',
      'Escribe el nombre y elige la categoría (por ejemplo, Carne o Huevos).',
      'Elige cómo lo vendes: por kilo, litro, pieza, docena…',
      'Escribe el precio y la cantidad que tienes disponible.',
      'Deja encendido "Publicar para los consumidores" y toca "Registrar producto".',
    ],
    tip: 'Cuando se guarde verás un aviso verde arriba de la pantalla.',
    action: { label: 'Registrar un producto', href: '/product-form' },
  },
  {
    id: 'edit',
    icon: 'edit',
    title: 'Cómo modificar un producto',
    summary: 'Cambia el precio, el nombre o cualquier dato.',
    steps: [
      'Entra a la pestaña "Mis productos".',
      'Busca el producto y toca "Editar".',
      'Cambia lo que necesites, por ejemplo el precio.',
      'Toca "Guardar cambios". Los consumidores verán el nuevo precio.',
    ],
    tip: 'Para quitarlo un tiempo sin borrarlo, toca "Pausar". Después lo publicas con "Publicar".',
    action: { label: 'Ir a Mis productos', href: '/my-products' },
  },
  {
    id: 'stock',
    icon: 'products',
    title: 'Cómo administrar las existencias',
    summary: 'Mantén al día cuánto te queda de cada producto.',
    steps: [
      'Entra a "Mis productos".',
      'En cada producto, junto a "Cantidad disponible", toca + para sumar o − para restar.',
      'Si llega a 0, el producto aparece como agotado.',
      'Cuando tengas más, vuelve a sumar con +.',
    ],
    tip: 'Cuando alguien hace un pedido, la cantidad baja sola.',
    action: { label: 'Ir a Mis productos', href: '/my-products' },
  },
  {
    id: 'orders',
    icon: 'orders',
    title: 'Cómo consultar y atender pedidos',
    summary: 'Acepta, prepara y entrega cada pedido.',
    steps: [
      'Entra a la pestaña "Pedidos". El número rojo avisa cuántos son nuevos.',
      'En "Nuevos", toca un pedido para ver qué pidieron.',
      'Toca "Aceptar pedido", o "Rechazar pedido" si no puedes surtirlo.',
      'Conforme avances, toca "Empezar a preparar", "Marcar como listo" y al final "Marcar como entregado".',
    ],
    tip: 'El consumidor ve en su teléfono en qué paso va su pedido.',
    action: { label: 'Ver mis pedidos', href: '/received-orders' },
  },
  {
    id: 'sales',
    icon: 'sales',
    title: 'Cómo revisar el historial de ventas',
    summary: 'Mira cuánto vendiste y quién te compró.',
    steps: [
      'Entra a la pestaña "Ventas".',
      'Arriba verás lo vendido hoy, esta semana y este mes.',
      'Abajo está la lista de ventas. Toca una para ver el detalle.',
      'Toca "Estadísticas" para ver la gráfica y tus productos más vendidos.',
    ],
    tip: 'Una venta cuenta cuando marcas el pedido como "entregado".',
    action: { label: 'Ver mis ventas', href: '/sales' },
  },
];

/** Ayuda para el productor: cinco guías cortas, paso a paso. */
export default function ProducerHelp() {
  const router = useRouter();
  const { producer } = useApp();
  const [open, setOpen] = useState<string | null>(GUIDES[0].id);
  if (!producer) return <Redirect href="/" />;

  return (
    <ScreenContainer header={<ScreenHeader title="Ayuda" subtitle="Aprende a usar Cosecha Justa" onBack={() => goBack(router)} />}>
      <Card variant="tint">
        <AppText variant="title">¿Qué quieres aprender?</AppText>
        <AppText color={colors.text.secondary}>Toca una tarjeta para ver los pasos.</AppText>
      </Card>

      {GUIDES.map((g, i) => {
        const isOpen = open === g.id;
        return (
          <FadeInView key={g.id} index={i}>
            <Card variant="outlined" padding={0}>
              <Pressable
                onPress={() => setOpen(isOpen ? null : g.id)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                accessibilityLabel={g.title}
                style={({ pressed }) => [styles.head, pressed ? { backgroundColor: colors.surface.tint } : null]}
              >
                <View style={styles.iconWrap}>
                  <Icon name={g.icon} size="md" color={colors.text.link} />
                </View>
                <View style={{ flex: 1 }}>
                  <AppText variant="title">{g.title}</AppText>
                  <AppText variant="bodySmall" color={colors.text.secondary}>{g.summary}</AppText>
                </View>
                <View style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }}>
                  <Icon name="down" size="sm" color={colors.text.secondary} />
                </View>
              </Pressable>
              {isOpen ? (
                <FadeInView style={styles.body}>
                  {g.steps.map((s, n) => (
                    <View key={s} style={styles.step}>
                      <View style={styles.num}>
                        <AppText variant="label" color={colors.text.onBrand}>{n + 1}</AppText>
                      </View>
                      <AppText style={{ flex: 1 }}>{s}</AppText>
                    </View>
                  ))}
                  {g.tip ? (
                    <View style={styles.tip}>
                      <Icon name="info" size="sm" color={colors.text.accent} />
                      <AppText variant="bodySmall" color={colors.text.accent} style={{ flex: 1 }}>{g.tip}</AppText>
                    </View>
                  ) : null}
                  {g.action ? <Button label={g.action.label} variant="secondary" fullWidth onPress={() => router.push(g.action!.href)} /> : null}
                </FadeInView>
              ) : null}
            </Card>
          </FadeInView>
        );
      })}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing[3], padding: spacing[4], borderRadius: radius.lg },
  iconWrap: { width: 48, height: 48, borderRadius: radius.md, backgroundColor: colors.surface.tint, alignItems: 'center', justifyContent: 'center' },
  body: { gap: spacing[3], paddingHorizontal: spacing[4], paddingBottom: spacing[4] },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing[3] },
  num: { width: 28, height: 28, borderRadius: radius.pill, backgroundColor: colors.action.primary.background, alignItems: 'center', justifyContent: 'center' },
  tip: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing[2], padding: spacing[3], borderRadius: radius.md, backgroundColor: colors.surface.accent },
});
