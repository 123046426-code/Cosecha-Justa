import { useContext, useRef, useState, type Ref } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps, type ViewInstance } from 'react-native';
import { borderWidth, colors, radius, spacing, typography } from '../../theme';
import type { IconName } from '../../theme/icons';
import { AppText } from './AppText';
import { FormScrollContext } from './FormScroll';
import { Icon } from './Icon';

type Props = Omit<TextInputProps, 'style'> & {
  label: string;
  helper?: string;
  error?: string;
  success?: string;
  icon?: IconName;
  /** Campo de contraseña con botón mostrar/ocultar. */
  password?: boolean;
  /** Texto fijo a la derecha, por ejemplo "MXN" o "kg". */
  suffix?: string;
  required?: boolean;
  /** Referencia al campo, para pasar el foco al siguiente con el botón del teclado. */
  inputRef?: Ref<TextInputInstance>;
};

/** Campo de texto con etiqueta, ayuda, error y éxito. Estados: normal · enfocado · error · éxito · deshabilitado. */
export function TextField({ label, helper, error, success, icon, password, suffix, required, editable = true, multiline, inputRef, ...input }: Props) {
  const [focused, setFocused] = useState(false);
  const wrapRef = useRef<ViewInstance>(null);
  const form = useContext(FormScrollContext);

  // Al enfocar, desplaza la pantalla para que el campo quede visible por encima del teclado.
  const scrollIntoView = () => {
    if (!form) return;
    setTimeout(() => {
      const node = wrapRef.current;
      const content = form.contentRef.current;
      if (!node || !content) return;
      node.measureLayout(content, (_x, y) => form.scrollTo(Math.max(y - 96, 0)), () => {});
    }, Platform.OS === 'ios' ? 120 : 280);
  };

  const [hidden, setHidden] = useState(true);
  const borderColor = error ? colors.border.error : focused ? colors.border.focus : success ? colors.border.focus : colors.border.input;
  const message = error ?? success ?? helper;
  const messageColor = error ? colors.feedback.error.foreground : success ? colors.feedback.success.foreground : colors.text.secondary;

  return (
    <View ref={wrapRef} collapsable={false} style={styles.wrap}>
      <AppText variant="label">
        {label}
        {required ? <AppText variant="label" color={colors.feedback.error.foreground}>{' *'}</AppText> : null}
      </AppText>
      <View
        style={[
          styles.field,
          { borderColor, borderWidth: focused || error ? borderWidth.medium : borderWidth.thin },
          multiline ? styles.multiline : null,
          !editable ? styles.disabled : null,
        ]}
      >
        {icon ? <Icon name={icon} size="sm" color={colors.text.muted} /> : null}
        <TextInput
          {...input}
          ref={inputRef}
          editable={editable}
          returnKeyType={input.returnKeyType ?? (multiline ? 'default' : 'done')}
          blurOnSubmit={input.blurOnSubmit ?? !multiline}
          multiline={multiline}
          secureTextEntry={password ? hidden : input.secureTextEntry}
          onFocus={(e) => {
            setFocused(true);
            scrollIntoView();
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            input.onBlur?.(e);
          }}
          accessibilityLabel={label}
          placeholderTextColor={colors.text.muted}
          style={[styles.input, multiline ? { textAlignVertical: 'top', minHeight: 88 } : null]}
        />
        {suffix ? <AppText variant="label" color={colors.text.muted}>{suffix}</AppText> : null}
        {password ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Mostrar contraseña' : 'Ocultar contraseña'}
          >
            <Icon name={hidden ? 'eye' : 'eyeOff'} size="sm" color={colors.text.secondary} />
          </Pressable>
        ) : null}
      </View>
      {message || (multiline && input.maxLength) ? (
        <View style={styles.message}>
          {error ? <Icon name="alert" size="xs" color={messageColor} /> : success ? <Icon name="checkCircle" size="xs" color={messageColor} /> : null}
          <AppText variant="bodySmall" color={messageColor} style={{ flex: 1 }}>
            {message}
          </AppText>
          {multiline && input.maxLength ? (
            <AppText variant="caption" color={colors.text.muted}>{(input.value ?? '').length}/{input.maxLength}</AppText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing[2] },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    minHeight: 52,
    paddingHorizontal: spacing[4],
    borderRadius: radius.md,
    backgroundColor: colors.surface.default,
  },
  multiline: { alignItems: 'flex-start', paddingVertical: spacing[3] },
  disabled: { backgroundColor: colors.action.disabled.background },
  input: { ...typography.body, flex: 1, color: colors.text.primary, paddingVertical: spacing[2] },
  message: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing[1] },
});
