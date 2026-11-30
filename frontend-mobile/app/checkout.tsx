import { useState } from 'react';
import { View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';

import { AppText, Button, Card, Divider, InlineMessage, OptionCard, ScreenContainer, ScreenHeader, SectionHeader, TextField, useToast } from '@/components';
import { DELIVERY_METHODS, unitName } from '@/constants/catalog';
import { useApp } from '@/store/AppStore';
import { colors, spacing } from '@/theme';
import type { DeliveryMethod } from '@/types';
import { formatMoney, formatQty } from '@/utils/format';
import { goBack } from '@/utils/navigation';

export default function Checkout() {
  const router = useRouter();
  const { user, cartLines, cartTotal, placeOrder } = useApp();
  const toast = useToast();
  const [method, setMethod] = useState<DeliveryMethod>('pickup');
  const [address, setAddress] = useState(user?.address ?? '');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [addressTried, setAddressTried] = useState(false);
  const [sending, setSending] = useState(false);

  if (!user || user.role !== 'consumer') return <Redirect href="/" />;
  if (cartLines.length === 0 && !sending) return <Redirect href="/cart" />;

  const producers = [...new Map(cartLines.map((d) => [d.producer.id, d.producer])).values()];
  const unsupported = producers.filter((p) => !p.deliveryOptions.includes(method));
  const blocked = unsupported.length > 0 || cartLines.some((d) => d.problem);

  const addressError = method === 'delivery' && addressTried && address.trim().length < 5 ? 'Escribe tu dirección completa: calle, número y colonia.' : undefined;

  const confirm = async () => {
    if (sending) return; // evita enviar dos veces el mismo pedido
    setError('');
    if (method === 'delivery' && address.trim().length < 5) {
      setAddressTried(true);
      toast.error('Falta la dirección de entrega.');
      return;
    }
    setSending(true);
    const r = await placeOrder({ method, address, notes });
    if (!r.ok) {
      setSending(false);
      return setError(r.error);
    }
    toast.success(r.value.length > 1 ? `Pedidos enviados (${r.value.length}). Los productores los revisarán pronto.` : 'Pedido enviado. El productor lo revisará pronto.');
    router.replace({ pathname: '/orders', params: { placed: String(r.value.length) } });
  };

  return (
    <ScreenContainer
      header={<ScreenHeader title="Confirmar pedido" onBack={() => goBack(router)} />}
      footer={
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <AppText variant="title">Total a pagar</AppText>
            <AppText variant="price" color={colors.text.link}>{formatMoney(cartTotal)}</AppText>
          </View>
          <Button label="Confirmar pedido" size="lg" fullWidth disabled={blocked} loading={sending} onPress={confirm} />
        </>
      }
    >
      <SectionHeader title="Tu pedido" />
      {producers.map((p) => {
        const lines = cartLines.filter((d) => d.producer.id === p.id);
        return (
          <Card key={p.id} variant="outlined">
            <AppText variant="label">{p.emoji} {p.farmName}</AppText>
            <View style={{ gap: spacing[2], marginTop: spacing[3] }}>
              {lines.map((d) => (
                <View key={d.product.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing[3] }}>
                  <AppText variant="bodySmall" style={{ flex: 1 }}>{formatQty(d.line.quantity)} {unitName(d.product.unit, d.line.quantity)} · {d.product.name}</AppText>
                  <AppText variant="bodySmall">{formatMoney(d.subtotal)}</AppText>
                </View>
              ))}
              <Divider />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <AppText variant="label">Subtotal</AppText>
                <AppText variant="label">{formatMoney(lines.reduce((s, d) => s + d.subtotal, 0))}</AppText>
              </View>
            </View>
          </Card>
        );
      })}
      {producers.length > 1 ? <InlineMessage tone="info" text={`Tu compra incluye ${producers.length} productores: se enviará un pedido a cada uno.`} /> : null}

      <SectionHeader title="¿Cómo lo recibirás?" />
      {(Object.keys(DELIVERY_METHODS) as DeliveryMethod[]).map((m) => (
        <OptionCard key={m} icon={DELIVERY_METHODS[m].icon} title={DELIVERY_METHODS[m].label} description={DELIVERY_METHODS[m].description} selected={method === m} onPress={() => setMethod(m)} />
      ))}
      {unsupported.length > 0 ? (
        <InlineMessage tone="warning" text={`${unsupported.map((p) => p.farmName).join(', ')} no ofrece esta opción. Elige otra o quita sus productos del carrito.`} />
      ) : null}
      {method === 'delivery' ? (
        <TextField label="Dirección de entrega" required icon="location" value={address} onChangeText={setAddress} error={addressError} multiline maxLength={150} placeholder="Calle, número, colonia, municipio" />
      ) : null}
      <TextField label="Notas para el productor (opcional)" value={notes} onChangeText={setNotes} multiline maxLength={200} placeholder="Ej. Horario preferido para recibir" />

      <Card variant="tint">
        <View style={{ flexDirection: 'row', gap: spacing[3] }}>
          <AppText variant="h3">💵</AppText>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="label">Pago al recibir (efectivo)</AppText>
            <AppText variant="bodySmall" color={colors.text.secondary}>Por ahora no se procesan pagos en línea: pagas al recibir tu pedido.</AppText>
          </View>
        </View>
      </Card>
      {error ? <InlineMessage tone="error" text={error} /> : null}
    </ScreenContainer>
  );
}
