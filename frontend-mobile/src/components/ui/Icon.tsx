import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme';
import { iconRegistry, iconSize, type IconName, type IconSize } from '../../theme/icons';

type Props = { name: IconName; size?: IconSize; color?: string };

/**
 * Reglas de uso:
 *  · Icono + texto siempre que sea posible (personas con poca experiencia tecnológica).
 *  · Un icono solo (sin texto) debe tener accessibilityLabel en su contenedor.
 *  · Color por defecto: texto secundario. En acciones: color de la acción.
 *  · Tamaños: xs 16 (texto) · sm 20 (botones/campos) · md 24 (navegación) · lg 32 · xl 48.
 */
export function Icon({ name, size = 'md', color = colors.text.secondary }: Props) {
  return <Ionicons name={iconRegistry[name]} size={iconSize[size]} color={color} />;
}
