import { useRef } from 'react';
import type { LayoutChangeEvent, ScrollViewInstance } from 'react-native';

/**
 * Ayuda para formularios largos: guarda la posición de cada campo y, al fallar la validación,
 * desplaza la pantalla hasta el primer campo con error (para que el error nunca quede fuera de vista).
 */
export function useFormScroll() {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const ys = useRef<Record<string, number>>({});
  const onLayout = (key: string) => (e: LayoutChangeEvent) => {
    ys.current[key] = e.nativeEvent.layout.y;
  };
  /** `order`: campos de arriba hacia abajo. */
  const scrollToFirstError = (order: string[], errors: Record<string, string | undefined>) => {
    const key = order.find((k) => errors[k]);
    if (key === undefined) return;
    scrollRef.current?.scrollTo({ y: Math.max((ys.current[key] ?? 0) - 16, 0), animated: true });
  };
  return { scrollRef, onLayout, scrollToFirstError };
}
