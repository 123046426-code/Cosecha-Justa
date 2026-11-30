import { useEffect, useRef, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, type StyleProp, type ViewStyle } from 'react-native';

type Props = {
  children: ReactNode;
  /** Posición en una lista: cada elemento espera un poco más (máx. 8) para aparecer en cascada. */
  index?: number;
  delay?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * Aparición suave (opacidad + leve desplazamiento) al mostrarse. Solo usa el motor nativo y respeta
 * la opción "reducir movimiento" del sistema. Para repetirla al cambiar de sección, usa `key`.
 */
export function FadeInView({ children, index = 0, delay, style }: Props) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let cancelled = false;
    const run = () =>
      Animated.timing(v, {
        toValue: 1,
        duration: 320,
        delay: delay ?? Math.min(index, 8) * 50,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) v.setValue(1);
        else run();
      })
      .catch(() => {
        if (!cancelled) v.setValue(1);
      });
    return () => {
      cancelled = true;
      v.stopAnimation();
    };
  }, [v, index, delay]);

  return (
    <Animated.View style={[{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }, style]}>
      {children}
    </Animated.View>
  );
}
