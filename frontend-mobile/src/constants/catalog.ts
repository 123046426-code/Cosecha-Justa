import { derived } from '../theme/colors';
import type { IconName } from '../theme/icons';
import type { CategoryId, DeliveryMethod, OrderStatus, UnitId } from '../types';
import { normalizeText } from '../utils/format';

/** Categorías. Orden pensado para dar visibilidad a los productos ganaderos sin excluir los agrícolas. */
export interface CategoryInfo {
  id: CategoryId;
  label: string;
  emoji: string;
  tint: string;
}

export const CATEGORIES: CategoryInfo[] = [
  { id: 'carne', label: 'Carne', emoji: '🥩', tint: derived.category.carne },
  { id: 'lacteos', label: 'Leche y derivados', emoji: '🥛', tint: derived.category.lacteos },
  { id: 'huevos', label: 'Huevos', emoji: '🥚', tint: derived.category.huevos },
  { id: 'frutas', label: 'Frutas', emoji: '🍎', tint: derived.category.frutas },
  { id: 'verduras', label: 'Verduras', emoji: '🥕', tint: derived.category.verduras },
  { id: 'cereales', label: 'Cereales', emoji: '🌽', tint: derived.category.cereales },
  { id: 'otros', label: 'Otros productos locales', emoji: '🧺', tint: derived.category.otros },
];

export const getCategory = (id: CategoryId): CategoryInfo =>
  CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];

/** Emoji representativo según el nombre del producto; si no hay coincidencia, el de su categoría. */
const EMOJI_KEYWORDS: [string, string][] = [
  ['queso', '🧀'], ['requeson', '🧀'], ['panela', '🧀'], ['mantequilla', '🧈'],
  ['yogur', '🥛'], ['leche', '🥛'], ['crema', '🥛'],
  ['huevo', '🥚'], ['pollo', '🍗'], ['gallina', '🍗'], ['cerdo', '🥓'], ['puerco', '🥓'],
  ['chorizo', '🌭'], ['borrego', '🥩'], ['cordero', '🥩'], ['res', '🥩'], ['carne', '🥩'],
  ['naranja', '🍊'], ['limon', '🍋'], ['manzana', '🍎'], ['fresa', '🍓'], ['platano', '🍌'],
  ['aguacate', '🥑'], ['durazno', '🍑'], ['uva', '🍇'], ['pera', '🍐'],
  ['jitomate', '🍅'], ['tomate', '🍅'], ['zanahoria', '🥕'], ['lechuga', '🥬'], ['espinaca', '🥬'],
  ['cilantro', '🌿'], ['calabacita', '🥒'], ['pepino', '🥒'], ['chile', '🌶️'], ['cebolla', '🧅'],
  ['papa', '🥔'], ['nopal', '🌵'], ['maiz', '🌽'], ['frijol', '🌱'], ['avena', '🌾'],
  ['trigo', '🌾'], ['sorgo', '🌾'], ['cebada', '🌾'], ['miel', '🍯'],
];

export function productEmoji(name: string, category: CategoryId): string {
  const words = normalizeText(name).split(/[^a-z]+/).filter(Boolean);
  for (const [key, emoji] of EMOJI_KEYWORDS) {
    if (words.some((w) => w === key)) return emoji;
  }
  for (const [key, emoji] of EMOJI_KEYWORDS) {
    if (key.length > 3 && words.some((w) => w.startsWith(key))) return emoji;
  }
  return getCategory(category).emoji;
}

/** Unidades de venta. `step` = incremento al cambiar cantidades. */
export interface UnitInfo {
  id: UnitId;
  label: string;
  singular: string;
  plural: string;
  step: number;
}

export const UNITS: UnitInfo[] = [
  { id: 'kg', label: 'Kilogramo (kg)', singular: 'kg', plural: 'kg', step: 0.5 },
  { id: 'litro', label: 'Litro', singular: 'litro', plural: 'litros', step: 1 },
  { id: 'pieza', label: 'Pieza', singular: 'pieza', plural: 'piezas', step: 1 },
  { id: 'docena', label: 'Docena', singular: 'docena', plural: 'docenas', step: 1 },
  { id: 'paquete', label: 'Paquete', singular: 'paquete', plural: 'paquetes', step: 1 },
  { id: 'manojo', label: 'Manojo', singular: 'manojo', plural: 'manojos', step: 1 },
];

/** Unidades que admiten fracciones (1.5 kg). Las demás se venden completas (3 piezas). */
export const allowsDecimals = (id: UnitId): boolean => id === 'kg' || id === 'litro';

export const getUnit = (id: UnitId): UnitInfo => UNITS.find((u) => u.id === id) ?? UNITS[0];
export const unitName = (id: UnitId, qty = 1): string =>
  qty === 1 ? getUnit(id).singular : getUnit(id).plural;

/** Estados de pedido. Son los mismos que ve el productor y el consumidor. */
export type Tone = 'neutral' | 'success' | 'warning' | 'error' | 'info';

export const ORDER_STATUS: Record<
  OrderStatus,
  { label: string; tone: Tone; consumerText: string; producerText: string }
> = {
  pending: {
    label: 'Pendiente',
    tone: 'warning',
    consumerText: 'Esperando que el productor confirme tu pedido.',
    producerText: 'Nuevo pedido: acéptalo o recházalo.',
  },
  accepted: {
    label: 'Aceptado',
    tone: 'info',
    consumerText: 'El productor aceptó tu pedido.',
    producerText: 'Aceptaste este pedido. Empieza a prepararlo.',
  },
  preparing: {
    label: 'En preparación',
    tone: 'info',
    consumerText: 'El productor está preparando tu pedido.',
    producerText: 'Estás preparando este pedido.',
  },
  ready: {
    label: 'Listo',
    tone: 'success',
    consumerText: 'Tu pedido está listo para entrega o recolección.',
    producerText: 'Pedido listo. Entrégalo al consumidor.',
  },
  delivered: {
    label: 'Entregado',
    tone: 'success',
    consumerText: 'Pedido entregado. ¡Gracias por comprar local!',
    producerText: 'Pedido entregado.',
  },
  rejected: {
    label: 'Rechazado',
    tone: 'error',
    consumerText: 'El productor no pudo atender este pedido.',
    producerText: 'Rechazaste este pedido.',
  },
  cancelled: {
    label: 'Cancelado',
    tone: 'neutral',
    consumerText: 'Cancelaste este pedido.',
    producerText: 'El consumidor canceló este pedido.',
  },
};

/** Flujo principal que se muestra en la línea de seguimiento. */
export const ORDER_FLOW: OrderStatus[] = ['pending', 'accepted', 'preparing', 'ready', 'delivered'];

export const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['accepted', 'rejected'],
  accepted: ['preparing'],
  preparing: ['ready'],
  ready: ['delivered'],
  delivered: [],
  rejected: [],
  cancelled: [],
};

export const NEXT_ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  accepted: 'Aceptar pedido',
  preparing: 'Empezar a preparar',
  ready: 'Marcar como listo',
  delivered: 'Marcar como entregado',
};

export const ACTIVE_STATUSES: OrderStatus[] = ['pending', 'accepted', 'preparing', 'ready'];

export const DELIVERY_METHODS: Record<
  DeliveryMethod,
  { label: string; description: string; icon: IconName }
> = {
  pickup: {
    label: 'Recoger con el productor',
    description: 'Pasas por tu pedido al lugar que acuerde el productor.',
    icon: 'pickup',
  },
  delivery: {
    label: 'Entrega a domicilio',
    description: 'El productor lleva el pedido a tu dirección.',
    icon: 'delivery',
  },
};

export const LOW_STOCK_THRESHOLD = 5;
