import { useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View, type ScrollViewInstance, type StyleProp, type ViewInstance, type ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRefresh } from '../../services/refreshContext';
import { useKeyboardVisible } from '../../utils/keyboard';
import { FormScrollContext } from './FormScroll';
import { borderWidth, colors, layout, radius, shadows, spacing } from '../../theme';
import type { IconName } from '../../theme/icons';
import { AppText } from './AppText';
import { Icon } from './Icon';

type ScreenProps = {
  children: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  /** false para listas con su propio scroll (FlatList). */
  scroll?: boolean;
  /** true dentro de pestañas: la barra inferior ya cubre el área segura. */
  inTabs?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  /** Para desplazar la pantalla desde fuera (p. ej. hasta el primer campo con error). */
  scrollRef?: RefObject<ScrollViewInstance | null>;
};

/**
 * Contenedor estándar de pantalla: área segura, scroll, ancho máximo y pie fijo opcional.
 * Con el teclado abierto: el contenido y el pie suben juntos (nada queda tapado), se puede cerrar el
 * teclado arrastrando, y los campos de texto se desplazan solos a la vista (ver TextField).
 */
export function ScreenContainer({ children, header, footer, scroll = true, inTabs, contentStyle, scrollRef }: ScreenProps) {
  // Con pestañas o con pie fijo, el área segura inferior ya la cubre la barra correspondiente.
  const edges = inTabs || footer ? (['top', 'left', 'right'] as const) : (['top', 'left', 'right', 'bottom'] as const);
  const ownRef = useRef<ScrollViewInstance>(null);
  const ref = scrollRef ?? ownRef;
  const contentRef = useRef<ViewInstance>(null);
  const keyboardOpen = useKeyboardVisible();
  const refresh = useRefresh(); // "jalar hacia abajo" vuelve a descargar los datos de la API
  const ctx = useMemo(() => ({ contentRef, scrollTo: (y: number) => ref.current?.scrollTo({ y, animated: true }) }), [ref]);
  return (
    <SafeAreaView style={styles.safe} edges={[...edges]}>
      {header}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        {scroll ? (
          <FormScrollContext.Provider value={ctx}>
            <ScrollView
              ref={ref}
              contentContainerStyle={[styles.scroll, keyboardOpen ? { paddingBottom: 160 } : null]}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
              refreshControl={
                refresh ? (
                  <RefreshControl refreshing={refresh.refreshing} onRefresh={refresh.onRefresh} tintColor={colors.action.primary.background} colors={[colors.action.primary.background]} />
                ) : undefined
              }
            >
              <View ref={contentRef} collapsable={false} style={[styles.content, contentStyle]}>{children}</View>
            </ScrollView>
          </FormScrollContext.Provider>
        ) : (
          <View style={[{ flex: 1 }, contentStyle]}>{children}</View>
        )}
        {footer ? <StickyFooter inTabs={inTabs}>{footer}</StickyFooter> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Barra de acción fija en la parte inferior (total + botón principal). */
export function StickyFooter({ children, inTabs }: { children: ReactNode; inTabs?: boolean }) {
  const insets = useSafeAreaInsets();
  const keyboardOpen = useKeyboardVisible();
  // Con el teclado abierto el pie queda pegado a él: no hace falta el margen del área segura.
  const bottom = keyboardOpen || inTabs ? spacing[3] : Math.max(insets.bottom, spacing[4]);
  return <View style={[styles.footer, { paddingBottom: bottom }]}>{children}</View>;
}

type HeaderProps = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode;
};

/** Encabezado de pantalla: botón atrás, título, subtítulo y acción a la derecha. */
export function ScreenHeader({ title, subtitle, onBack, right }: HeaderProps) {
  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable onPress={onBack} hitSlop={8} accessibilityRole="button" accessibilityLabel="Regresar" style={styles.back}>
          <Icon name="back" size="md" color={colors.text.primary} />
        </Pressable>
      ) : null}
      <View style={{ flex: 1 }}>
        <AppText variant="h2" numberOfLines={1}>{title}</AppText>
        {subtitle ? <AppText variant="bodySmall" color={colors.text.secondary} numberOfLines={1}>{subtitle}</AppText> : null}
      </View>
      {right}
    </View>
  );
}

export function SectionHeader({ title, actionLabel, onAction }: { title: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={styles.section}>
      <AppText variant="h3" style={{ flex: 1 }}>{title}</AppText>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button">
          <AppText variant="label" color={colors.text.link}>{actionLabel}</AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Divider() {
  return <View style={{ height: borderWidth.thin, backgroundColor: colors.border.default }} />;
}

export function StatCard({ label, value, icon, tone = 'tint' }: { label: string; value: string; icon: IconName; tone?: 'tint' | 'accent' | 'earth' | 'default' }) {
  const bg = tone === 'default' ? colors.surface.default : colors.surface[tone];
  return (
    <View style={[styles.stat, { backgroundColor: bg }, tone === 'default' ? shadows.sm : null]}>
      <Icon name={icon} size="md" color={colors.text.link} />
      <AppText variant="price">{value}</AppText>
      <AppText variant="caption" color={colors.text.secondary}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1 },
  content: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    padding: layout.screenPaddingX,
    paddingBottom: spacing[10],
    gap: spacing[5],
  },
  footer: {
    paddingTop: spacing[3],
    paddingHorizontal: layout.screenPaddingX,
    backgroundColor: colors.surface.default,
    borderTopWidth: borderWidth.thin,
    borderTopColor: colors.border.default,
    gap: spacing[3],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingHorizontal: layout.screenPaddingX,
    paddingTop: spacing[3],
    paddingBottom: spacing[2],
  },
  back: {
    width: 44,
    height: 44,
    marginLeft: -spacing[2],
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  stat: { flex: 1, minWidth: 140, gap: spacing[1], padding: spacing[4], borderRadius: radius.lg },
});
