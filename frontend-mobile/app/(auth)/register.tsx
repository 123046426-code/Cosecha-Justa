import { useRef, useState } from 'react';
import { type TextInputInstance, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppText, Button, InlineMessage, OptionCard, ScreenContainer, ScreenHeader, TextField } from '@/components';
import { validateRegister, type RegisterInput } from '@/domain/auth';
import { useApp } from '@/store/AppStore';
import { useFormScroll } from '@/utils/formScroll';
import { goBack } from '@/utils/navigation';

const ORDER = ['name', 'farmName', 'location', 'email', 'password', 'confirm'];

export default function Register() {
  const router = useRouter();
  const { db, register } = useApp();
  const [role, setRole] = useState<'consumer' | 'producer'>('consumer');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', farmName: '', location: '' });
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState('');
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: k === 'email' ? v.replace(/\s/g, '') : v }));
  const touch = (k: string) => () => setTouched((t) => ({ ...t, [k]: true }));

  const farmRef = useRef<TextInputInstance>(null);
  const locationRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);
  const { scrollRef, onLayout, scrollToFirstError } = useFormScroll();

  const input: RegisterInput = { name: form.name, email: form.email, password: form.password, farmName: form.farmName, location: form.location, role };
  const live: Record<string, string> = validateRegister(input, db);
  if (form.confirm !== form.password) live.confirm = 'Las contraseñas no coinciden.';
  else if (!form.confirm) live.confirm = 'Escribe la contraseña otra vez para confirmarla.';
  // Los errores aparecen al salir de un campo o al intentar crear la cuenta, y se quitan al corregirlos.
  const shown = (k: string) => (submitted || touched[k] ? live[k] : undefined);
  const field = (k: string, el: React.ReactNode) => <View onLayout={onLayout(k)}>{el}</View>;

  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (busy) return;
    setSubmitted(true);
    setFormError('');
    if (Object.keys(live).length) {
      setFormError('Revisa los campos marcados en rojo.');
      scrollToFirstError(ORDER, live);
      return;
    }
    setBusy(true);
    const r = await register(input); // el servidor también valida (por ejemplo, correo ya registrado)
    setBusy(false);
    if (!r.ok) setFormError(r.error); // si funciona, el layout redirige al inicio del perfil
  };

  return (
    <ScreenContainer scrollRef={scrollRef} header={<ScreenHeader title="Crear cuenta" onBack={() => goBack(router)} />}>
      <AppText variant="title">¿Cómo vas a usar Cosecha Justa?</AppText>
      <OptionCard emoji="🛒" title="Soy consumidor" description="Quiero comprar productos locales." selected={role === 'consumer'} onPress={() => setRole('consumer')} />
      <OptionCard emoji="🧑‍🌾" title="Soy productor" description="Quiero publicar y vender mis productos." selected={role === 'producer'} onPress={() => setRole('producer')} />

      {field('name', <TextField label="Tu nombre" required value={form.name} onChangeText={set('name')} onBlur={touch('name')} error={shown('name')} autoCapitalize="words" autoComplete="name" maxLength={60} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => (role === 'producer' ? farmRef : emailRef).current?.focus()} placeholder="Nombre y apellido" />)}
      {role === 'producer' ? (
        <>
          {field('farmName', <TextField inputRef={farmRef} label="Nombre de tu rancho, granja o huerta" required value={form.farmName} onChangeText={set('farmName')} onBlur={touch('farmName')} error={shown('farmName')} autoCapitalize="words" maxLength={60} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => locationRef.current?.focus()} placeholder="Ej. Rancho La Esperanza" />)}
          {field('location', <TextField inputRef={locationRef} label="Municipio o localidad" required icon="location" value={form.location} onChangeText={set('location')} onBlur={touch('location')} error={shown('location')} autoCapitalize="words" maxLength={60} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => emailRef.current?.focus()} placeholder="Ej. Pedro Escobedo, Qro." />)}
        </>
      ) : null}
      {field('email', <TextField inputRef={emailRef} label="Correo electrónico" required icon="mail" value={form.email} onChangeText={set('email')} onBlur={touch('email')} error={shown('email')} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" maxLength={80} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => passwordRef.current?.focus()} placeholder="nombre@correo.com" />)}
      {field('password', <TextField inputRef={passwordRef} label="Contraseña" required icon="lock" value={form.password} onChangeText={set('password')} onBlur={touch('password')} error={shown('password')} password autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" maxLength={40} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => confirmRef.current?.focus()} helper="Mínimo 6 caracteres." />)}
      {field('confirm', <TextField inputRef={confirmRef} label="Confirmar contraseña" required icon="lock" value={form.confirm} onChangeText={set('confirm')} onBlur={touch('confirm')} error={shown('confirm')} success={!live.confirm && form.confirm ? 'Las contraseñas coinciden.' : undefined} password autoCapitalize="none" autoCorrect={false} autoComplete="new-password" maxLength={40} returnKeyType="go" onSubmitEditing={submit} />)}
      {formError ? <InlineMessage tone="error" text={formError} /> : null}
      <Button label="Crear cuenta" size="lg" fullWidth loading={busy} onPress={submit} />
      <InlineMessage tone="info" text="Tu cuenta se guarda en el servidor de Cosecha Justa. Tu contraseña se protege y nunca se guarda en el teléfono." />
    </ScreenContainer>
  );
}
