import { useRef, useState } from 'react';
import { type TextInputInstance, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppText, Button, Card, InlineMessage, OptionCard, ScreenContainer, ScreenHeader, SectionHeader, TextField, useToast } from '@/components';
import { validateProducerProfile } from '@/domain/auth';
import { DELIVERY_METHODS } from '@/constants/catalog';
import { useApp } from '@/store/AppStore';
import { colors, spacing } from '@/theme';
import type { DeliveryMethod } from '@/types';
import { API_URL } from '@/services/config';
import { sanitizePhone } from '@/utils/format';

export default function ProducerProfile() {
  const router = useRouter();
  const { producer, user, updateProducer, logout, resetDemoData } = useApp();
  const [form, setForm] = useState({
    farmName: producer?.farmName ?? '',
    ownerName: producer?.ownerName ?? '',
    location: producer?.location ?? '',
    description: producer?.description ?? '',
    phone: producer?.phone ?? '',
  });
  const [delivery, setDelivery] = useState<DeliveryMethod[]>(producer?.deliveryOptions ?? ['pickup']);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const toast = useToast();
  const ownerRef = useRef<TextInputInstance>(null);
  const locationRef = useRef<TextInputInstance>(null);
  const phoneRef = useRef<TextInputInstance>(null);
  const descriptionRef = useRef<TextInputInstance>(null);
  const [saving, setSaving] = useState(false);
  if (!producer || !user) return null;
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const toggle = (m: DeliveryMethod) => setDelivery((d) => (d.includes(m) ? d.filter((x) => x !== m) : [...d, m]));

  const patch = { ...form, farmName: form.farmName.trim(), ownerName: form.ownerName.trim(), location: form.location.trim(), phone: form.phone.trim(), description: form.description.trim(), deliveryOptions: delivery };
  const live = validateProducerProfile(patch);
  const shown = (k: string) => (submitted || touched[k] ? live[k] : undefined);
  const touch = (k: string) => () => setTouched((t) => ({ ...t, [k]: true }));

  const save = async () => {
    setSubmitted(true);
    if (Object.keys(live).length) {
      toast.error('Revisa los campos marcados en rojo. No se guardaron los cambios.');
      return;
    }
    setSaving(true);
    // La API también actualiza el nombre de la cuenta con el nombre del productor.
    const r = await updateProducer(patch);
    setSaving(false);
    if (!r.ok) {
      toast.error(`Error al guardar: ${r.error}`);
      return;
    }
    toast.success('Perfil guardado. Los consumidores ya ven los cambios.');
  };

  return (
    <ScreenContainer inTabs header={<ScreenHeader title="Mi perfil" subtitle={user.email} />}>
      <Card variant="outlined">
        <View style={{ gap: spacing[4] }}>
          <TextField label="Nombre del rancho, granja o huerta" required value={form.farmName} onChangeText={set('farmName')} onBlur={touch('farmName')} error={shown('farmName')} autoCapitalize="words" maxLength={60} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => ownerRef.current?.focus()} />
          <TextField inputRef={ownerRef} label="Nombre del productor" value={form.ownerName} onChangeText={set('ownerName')} onBlur={touch('ownerName')} error={shown('ownerName')} autoCapitalize="words" autoComplete="name" maxLength={60} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => locationRef.current?.focus()} />
          <TextField inputRef={locationRef} label="Municipio o localidad" required icon="location" value={form.location} onChangeText={set('location')} onBlur={touch('location')} error={shown('location')} autoCapitalize="words" maxLength={60} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => phoneRef.current?.focus()} />
          <TextField inputRef={phoneRef} label="Teléfono de contacto" icon="phone" value={form.phone} onChangeText={(t) => set('phone')(sanitizePhone(t))} onBlur={touch('phone')} error={shown('phone')} keyboardType="phone-pad" autoComplete="tel" maxLength={12} placeholder="10 dígitos" helper="Solo números, 10 dígitos." returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => descriptionRef.current?.focus()} />
          <TextField inputRef={descriptionRef} label="Cuéntales sobre tu producción" value={form.description} onChangeText={set('description')} multiline maxLength={400} placeholder="Qué produces, cómo lo cuidas, desde cuándo…" />
        </View>
      </Card>

      <SectionHeader title="Opciones de entrega" />
      {(Object.keys(DELIVERY_METHODS) as DeliveryMethod[]).map((m) => (
        <OptionCard key={m} mode="check" icon={DELIVERY_METHODS[m].icon} title={DELIVERY_METHODS[m].label} description={DELIVERY_METHODS[m].description} selected={delivery.includes(m)} onPress={() => toggle(m)} />
      ))}
      {shown('deliveryOptions') ? <InlineMessage tone="error" text={shown('deliveryOptions') as string} /> : null}
      <Button label="Guardar perfil" size="lg" fullWidth loading={saving} onPress={save} />
      <Button label="Ver cómo lo ven los consumidores" icon="eye" variant="secondary" fullWidth onPress={() => router.push(`/productor/${producer.id}`)} />

      <SectionHeader title="Más opciones" />
      <Button label="Ayuda: cómo usar la aplicación" icon="help" variant="secondary" fullWidth onPress={() => router.push('/producer-help')} />
      <Button label="Actualizar información" icon="refresh" variant="secondary" fullWidth onPress={() => { resetDemoData(); toast.success('Actualizando con los datos del servidor…'); }} />
      <Button label="Cerrar sesión" icon="logout" variant="danger" fullWidth onPress={() => void logout()} />
      <AppText variant="caption" color={colors.text.muted} align="center">Cosecha Justa · conectado a {API_URL.replace(/^https?:\/\//, '').replace(/\/api\/v1$/, '')}</AppText>
    </ScreenContainer>
  );
}
