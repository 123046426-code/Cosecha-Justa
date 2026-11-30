import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

/**
 * COSECHA JUSTA — Biblioteca de iconos
 * Un solo set (Ionicons, estilo "outline") con nombres SEMÁNTICOS.
 * Regla: las pantallas piden `home`, `cart`, `delivery`…, nunca el nombre de Ionicons.
 * Cambiar de librería o de estilo = editar este archivo.
 */
export const iconRegistry = {
  // Navegación
  home: 'home-outline',
  homeFilled: 'home',
  catalog: 'grid-outline',
  catalogFilled: 'grid',
  cart: 'cart-outline',
  cartFilled: 'cart',
  orders: 'receipt-outline',
  ordersFilled: 'receipt',
  profile: 'person-outline',
  profileFilled: 'person',
  store: 'storefront-outline',
  storeFilled: 'storefront',
  dashboard: 'stats-chart-outline',
  dashboardFilled: 'stats-chart',
  sales: 'cash-outline',
  salesFilled: 'cash',
  products: 'cube-outline',
  productsFilled: 'cube',
  back: 'chevron-back',
  next: 'chevron-forward',
  down: 'chevron-down',
  // Acciones
  search: 'search-outline',
  close: 'close',
  add: 'add',
  remove: 'remove',
  check: 'checkmark',
  edit: 'create-outline',
  trash: 'trash-outline',
  pause: 'pause-circle-outline',
  publish: 'play-circle-outline',
  filter: 'options-outline',
  sort: 'swap-vertical-outline',
  eye: 'eye-outline',
  eyeOff: 'eye-off-outline',
  logout: 'log-out-outline',
  refresh: 'refresh-outline',
  palette: 'color-palette-outline',
  help: 'help-circle-outline',
  chart: 'bar-chart-outline',
  trendUp: 'trending-up',
  trendDown: 'trending-down',
  // Estados
  checkCircle: 'checkmark-circle',
  alert: 'alert-circle',
  info: 'information-circle-outline',
  time: 'time-outline',
  // Contenido
  location: 'location-outline',
  phone: 'call-outline',
  mail: 'mail-outline',
  lock: 'lock-closed-outline',
  tag: 'pricetag-outline',
  cash: 'cash-outline',
  pickup: 'walk-outline',
  delivery: 'bicycle-outline',
  leaf: 'leaf-outline',
  people: 'people-outline',
} as const satisfies Record<string, IoniconName>;

export type IconName = keyof typeof iconRegistry;

/** Tamaños permitidos. xs: texto pequeño · sm: botones y campos · md: navegación · lg/xl: ilustración. */
export const iconSize = { xs: 16, sm: 20, md: 24, lg: 32, xl: 48 } as const;
export type IconSize = keyof typeof iconSize;
