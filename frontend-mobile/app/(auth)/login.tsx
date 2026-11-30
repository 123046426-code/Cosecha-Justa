import { useRef, useState } from 'react';
import { type TextInputInstance, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppText, Button, Card, InlineMessage, ScreenContainer, ScreenHeader, TextField } from '@/components';
import { DEMO_CONSUMER, DEMO_PRODUCER } from '@/data/seed';
import { useApp } from '@/store/AppStore';
import { colors, spacing } from '@/theme';
import { isValidEmail } from '@/utils/format';
import { goBack } from '@/utils/navigation';

export default function Login() {
  const router = useRouter();
  const { login } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState('');
  const passwordRef = useRef<TextInputInstance>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e = email, p = password) => {
    if (busy) return;
    const next: typeof errors = {};
    if (!e.trim()) next.email = 'Escribe tu correo.';
    else if (!isValidEmail(e)) next.email = 'Escribe un correo válido, por ejemplo nombre@correo.com.';
    if (!p) next.password = 'Escribe tu contraseña.';
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length) return;
    setBusy(true);
    const r = await login(e, p);
    setBusy(false);
    if (!r.ok) setFormError(r.error); // si entra, el layout redirige al inicio del perfil
  };

  return (
    <ScreenContainer header={<ScreenHeader title="Iniciar sesión" onBack={() => goBack(router)} />}>
      <TextField label="Correo electrónico" icon="mail" value={email} onChangeText={(t) => { setEmail(t.replace(/\s/g, '')); setErrors((x) => ({ ...x, email: undefined })); }} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" maxLength={80} returnKeyType="next" blurOnSubmit={false} onSubmitEditing={() => passwordRef.current?.focus()} placeholder="nombre@correo.com" />
      <TextField inputRef={passwordRef} label="Contraseña" icon="lock" value={password} onChangeText={(t) => { setPassword(t); setErrors((x) => ({ ...x, password: undefined })); }} error={errors.password} password autoCapitalize="none" autoCorrect={false} autoComplete="password" textContentType="password" maxLength={40} returnKeyType="go" onSubmitEditing={() => submit()} placeholder="Tu contraseña" />
      {formError ? <InlineMessage tone="error" text={formError} /> : null}
      <Button label="Entrar" size="lg" fullWidth loading={busy} onPress={() => submit()} />

      <Card variant="tint">
        <View style={{ gap: spacing[3] }}>
          <AppText variant="label">Cuentas de demostración</AppText>
          <AppText variant="bodySmall" color={colors.text.secondary}>
            Cuentas de prueba cargadas en el servidor (seed.sql). Contraseña de ambas: {DEMO_CONSUMER.password}
          </AppText>
          <Button label="Entrar como consumidor" icon="people" variant="secondary" fullWidth onPress={() => submit(DEMO_CONSUMER.email, DEMO_CONSUMER.password)} />
          <Button label="Entrar como productor" icon="store" variant="secondary" fullWidth onPress={() => submit(DEMO_PRODUCER.email, DEMO_PRODUCER.password)} />
        </View>
      </Card>
      <Button label="¿No tienes cuenta? Crear cuenta" variant="tertiary" fullWidth onPress={() => router.replace('/register')} />
    </ScreenContainer>
  );
}
