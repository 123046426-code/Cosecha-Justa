import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadows, spacing } from '../../theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

type ToastTone = 'success' | 'error' | 'info';
interface ToastApi {
  success: (text: string) => void;
  error: (text: string) => void;
  info: (text: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const STYLE: Record<ToastTone, { bg: string; fg: string; icon: 'checkCircle' | 'alert' | 'info' }> = {
  success: { bg: colors.action.primary.background, fg: colors.text.onBrand, icon: 'checkCircle' },
  error: { bg: colors.border.error, fg: '#FFFFFF', icon: 'alert' },
  info: { bg: colors.text.earth, fg: '#FFFFFF', icon: 'info' },
};

/**
 * Aviso breve y no invasivo (aparece arriba, se cierra solo o al tocarlo).
 * Está en la raíz de la app: sigue visible aunque la pantalla cambie (p. ej. al volver de guardar).
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: ToastTone } | null>(null);

  const hide = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    Animated.timing(anim, { toValue: 0, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(({ finished }) => {
      if (finished) setToast(null);
    });
  }, [anim]);

  const show = useCallback(
    (tone: ToastTone, text: string) => {
      if (timer.current) clearTimeout(timer.current);
      setToast({ text, tone });
      Animated.timing(anim, { toValue: 1, duration: 260, easing: Easing.out(Easing.back(1.2)), useNativeDriver: true }).start();
      timer.current = setTimeout(hide, tone === 'error' ? 5000 : 2800);
    },
    [anim, hide],
  );

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const api = useMemo<ToastApi>(
    () => ({ success: (t) => show('success', t), error: (t) => show('error', t), info: (t) => show('info', t) }),
    [show],
  );
  const s = toast ? STYLE[toast.tone] : null;

  return (
    <ToastContext.Provider value={api}>
      {children}
      {toast && s ? (
        <Animated.View
          pointerEvents="box-none"
          style={[styles.wrap, { top: insets.top + spacing[2], opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }] }]}
        >
          <Pressable
            onPress={hide}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            accessibilityLabel={toast.text}
            accessibilityHint="Toca para cerrar"
            style={[styles.toast, { backgroundColor: s.bg }]}
          >
            <Icon name={s.icon} size="md" color={s.fg} />
            <AppText variant="label" color={s.fg} style={{ flex: 1 }}>{toast.text}</AppText>
          </Pressable>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast debe usarse dentro de <ToastProvider>.');
  return ctx;
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: spacing[4], right: spacing[4], alignItems: 'center', zIndex: 100 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    width: '100%',
    maxWidth: 520,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    borderRadius: radius.md,
    ...shadows.md,
  },
});
