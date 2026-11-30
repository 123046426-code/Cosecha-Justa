import { useState } from 'react';
import { Keyboard, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { borderWidth, colors, radius, shadows, spacing } from '../../theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  emoji?: string;
}

type Props<T extends string> = {
  label: string;
  value: T | null;
  options: SelectOption<T>[];
  onChange: (v: T) => void;
  placeholder?: string;
  error?: string;
  required?: boolean;
};

/** Selector: abre una lista inferior con opciones grandes y fáciles de tocar. */
export function SelectField<T extends string>({ label, value, options, onChange, placeholder = 'Selecciona una opción', error, required }: Props<T>) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const current = options.find((o) => o.value === value);

  return (
    <View style={styles.wrap}>
      <AppText variant="label">
        {label}
        {required ? <AppText variant="label" color={colors.feedback.error.foreground}>{' *'}</AppText> : null}
      </AppText>
      <Pressable
        onPress={() => {
          Keyboard.dismiss();
          setOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current?.label ?? 'sin seleccionar'}`}
        style={[styles.field, { borderColor: error ? colors.border.error : colors.border.input }]}
      >
        <AppText color={current ? colors.text.primary : colors.text.muted} style={{ flex: 1 }}>
          {current ? `${current.emoji ? current.emoji + ' ' : ''}${current.label}` : placeholder}
        </AppText>
        <Icon name="down" size="sm" color={colors.text.secondary} />
      </Pressable>
      {error ? <AppText variant="bodySmall" color={colors.feedback.error.foreground}>{error}</AppText> : null}

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Cerrar selector" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing[4] }]}>
          <AppText variant="h3" style={{ marginBottom: spacing[3] }}>{label}</AppText>
          <ScrollView style={{ maxHeight: 360 }}>
            {options.map((o) => {
              const selected = o.value === value;
              return (
                <Pressable
                  key={o.value}
                  onPress={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={({ pressed }) => [styles.row, selected || pressed ? { backgroundColor: colors.surface.tint } : null]}
                >
                  <AppText style={{ flex: 1 }} variant={selected ? 'label' : 'body'}>
                    {o.emoji ? `${o.emoji}  ` : ''}
                    {o.label}
                  </AppText>
                  {selected ? <Icon name="check" size="sm" color={colors.text.link} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing[2] },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: spacing[4],
    borderRadius: radius.md,
    borderWidth: borderWidth.thin,
    backgroundColor: colors.surface.default,
  },
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing[5],
    ...shadows.lg,
  },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: spacing[3], borderRadius: radius.md },
});
