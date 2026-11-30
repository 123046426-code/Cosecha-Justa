import { Text, type TextProps, type TextStyle } from 'react-native';
import { colors, typography, type TypographyVariant } from '../../theme';

type Props = TextProps & {
  variant?: TypographyVariant;
  color?: string;
  align?: TextStyle['textAlign'];
};

/** Único componente de texto de la app: aplica la jerarquía tipográfica y el color por defecto. */
export function AppText({ variant = 'body', color = colors.text.primary, align, style, ...rest }: Props) {
  return <Text {...rest} style={[typography[variant], { color }, align ? { textAlign: align } : null, style]} />;
}
