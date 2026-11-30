import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { borderWidth, colors, radius, spacing, typography } from '../../theme';
import { Icon } from './Icon';

type Props = {
  value: string;
  onChangeText: (t: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
};

export function SearchField({ value, onChangeText, onSubmit, placeholder = 'Buscar productos o productores' }: Props) {
  return (
    <View style={styles.field}>
      <Icon name="search" size="sm" color={colors.text.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        placeholder={placeholder}
        placeholderTextColor={colors.text.muted}
        returnKeyType="search"
        autoCorrect={false}
        accessibilityLabel="Buscar"
        style={styles.input}
      />
      {value.length > 0 ? (
        <Pressable onPress={() => onChangeText('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Borrar búsqueda">
          <Icon name="close" size="sm" color={colors.text.secondary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    minHeight: 52,
    paddingHorizontal: spacing[4],
    borderRadius: radius.pill,
    borderWidth: borderWidth.thin,
    borderColor: colors.border.input,
    backgroundColor: colors.surface.default,
  },
  input: { ...typography.body, flex: 1, color: colors.text.primary, paddingVertical: spacing[2] },
});
