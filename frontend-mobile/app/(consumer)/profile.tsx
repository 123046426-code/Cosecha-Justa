import { useRef, useState } from 'react';
import { type TextInputInstance, View } from 'react-native';

import { AppText, Button, Card, ScreenContainer, ScreenHeader, SectionHeader, TextField, useToast } from '@/components';
import { validateUserProfile } from '@/domain/auth';
import { API_URL } from '@/services/config';
import { useApp } from '@/store/AppStore';
import { colors, spacing } from '@/theme';
import { sanitizePhone } from '@/utils/format';

export default function Profile() {
  const { user, updateProfile, logout, resetDemoData } = useApp();
  const toast = useToast();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [address, setAddress] = useState(user?.address ?? '');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const addressRef = useRef<TextInputInstance>(null);
  const phoneRef = useRef<TextInputInstance>(null);
  const [saving, setSaving] = useState(false);
  if (!user) return null;

  const patch = { name, phone: phone.trim(), address: address.trim() };
  const live = validateUserProfile(patch);
  const shown = (k: string) => (submitted || touched[k] ? live[k] : undefined);
  const touch = (k: string) => () => setTouched((t) => ({ ...t, [k]: true }));

  const save = async () => {
    setSubmitted(true);
    if (Object.keys(live).length) {
      toast.error('Revisa los campos marcados en rojo. No se guardaron los cambios.');
      return;
    }
    setSaving(true);
    const r = await updateProfile(patch);
    setSaving(false);
    if (r.ok) toast.success('Tus datos se guardaron correctamente.');
    else toast.error(`Error al guardar: ${r.error}`);
  };

  return (
    <ScreenContainer inTabs header={<ScreenHeader title="Mi perfil" subtitle={user.email} />}>
      <Card variant="outlined">
        <View style={{ gap: spacing[4] }}>
          <TextField label="Nombre" required value={name} onChangeText={setName} onBlur={touch('name')} error={shown('name')} autoCapitalize="words" autoComplete="name" maxLength={60} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => phoneRef.current?.focus()} />
          <TextField inputRef={phoneRef} label="Teléfono" icon="phone" value={phone} onChangeText={(t) => setPhone(sanitizePhone(t))} onBlur={touch('phone')} error={shown('phone')} keyboardType="phone-pad" autoComplete="tel" maxLength={12} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => addressRef.current?.focus()} placeholder="10 dígitos" helper="Solo números, 10 dígitos." />
          <TextField inputRef={addressRef} label="Dirección de entrega predeterminada" icon="location" value={address} onChangeText={setAddress} onBlur={touch('address')} error={shown('address')} multiline maxLength={150} helper="Se usará al elegir entrega a domicilio." />
          <Button label="Guardar cambios" fullWidth loading={saving} onPress={save} />
        </View>
      </Card>

      <SectionHeader title="Más opciones" />
      <Button
        label="Actualizar información"
        icon="refresh"
        variant="secondary"
        fullWidth
        onPress={() => {
          resetDemoData();
          toast.success('Actualizando con los datos del servidor…');
        }}
      />
      <Button label="Cerrar sesión" icon="logout" variant="danger" fullWidth onPress={() => void logout()} />
      <AppText variant="caption" color={colors.text.muted} align="center">Cosecha Justa · conectado a {API_URL.replace(/^https?:\/\//, '').replace(/\/api\/v1$/, '')}</AppText>
    </ScreenContainer>
  );
}
