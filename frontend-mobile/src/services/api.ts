/**
 * CLIENTE HTTP CENTRALIZADO de la API Cosecha Justa (FastAPI).
 *
 * Todas las pantallas pasan por el store (src/store/AppStore.tsx), y el store por aquí.
 * La app NUNCA se conecta directamente a PostgreSQL.
 */
import type { CartLine, CategoryId, DeliveryMethod, Order, OrderStatus, Producer, Product, ProductStatus, UnitId, User } from '../types';
import { API_URL, REQUEST_TIMEOUT_MS } from './config';

const MOBILE_API_PREFIX = '/mobile';

// ─── Errores ─────────────────────────────────────────────────────────────────
export class ApiError extends Error {
  constructor(message: string, public status: number, public code: string) {
    super(message);
  }
  /** Sin conexión, servidor apagado o tiempo de espera agotado. */
  get isNetwork() {
    return this.status === 0;
  }
}

const NETWORK_MESSAGE =
  'No hay conexión con el servidor. Revisa tu internet y que el teléfono esté en la misma red Wi-Fi que la computadora con la API.';

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;

export const setApiToken = (t: string | null) => {
  token = t;
};
export const setUnauthorizedHandler = (fn: (() => void) | null) => {
  onUnauthorized = fn;
};

async function request<T>(method: string, path: string, body?: unknown, query?: Record<string, string | number | boolean | undefined>): Promise<T> {
  const qs = query
    ? '?' + Object.entries(query).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`).join('&')
    : '';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${API_URL}${MOBILE_API_PREFIX}${path}${qs}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(NETWORK_MESSAGE, 0, 'network');
  } finally {
    clearTimeout(timer);
  }

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const d = data?.detail;
    const message = typeof d === 'string' ? d : d?.message ?? `Error del servidor (${res.status}). Inténtalo de nuevo.`;
    if (res.status === 401 && token && onUnauthorized) onUnauthorized();
    throw new ApiError(message, res.status, d?.code ?? 'error');
  }
  return data as T;
}

// ─── Formas de la API (JSON) ─────────────────────────────────────────────────
export interface ApiProducerProfile {
  id: number; user_id: number; farm_name: string; owner_name: string; location: string; description: string;
  phone: string; emoji: string; is_verified: boolean; delivery_options: string[];
  rating_average?: number | null; rating_count?: number;
}
export interface ApiUser {
  id: number; email: string; full_name: string; phone: string; role: 'productor' | 'consumidor' | 'administrador';
  is_active: boolean; created_at: string;
  producer_profile: ApiProducerProfile | null;
  consumer_profile: { default_address: string } | null;
}
export interface ApiToken { access_token: string; token_type: string; expires_at: string; user: ApiUser }
export interface ApiProduct {
  id: number; producer_id: number; name: string; description: string; category: string; category_name: string; unit: string;
  presentation: string; price: number; stock: number; status: ProductStatus; is_active: boolean; created_at: string; updated_at: string;
  producer: { id: number; farm_name: string; location: string; emoji: string };
}
export interface ApiCart { items: { product_id: number; quantity: number; subtotal: number; product: ApiProduct; problem: string | null }[]; total: number; count: number }
export interface ApiOrder {
  id: number; number: string; consumer_id: number; consumer_name: string; consumer_phone: string; producer_id: number; producer_name: string;
  status: OrderStatus; delivery_method: string; delivery_address: string; notes: string; total: number; rejection_reason: string;
  created_at: string; updated_at: string; delivered_at: string | null;
  items: { product_id: number; name: string; category: string; unit: string; price: number; quantity: number; subtotal: number }[];
  history: { status: OrderStatus; at: string; note: string }[];
  rating: { stars: number; comment: string; at: string } | null;
}
interface Page<T> { items: T[]; total: number }

// ─── Conversión a los modelos de la app (src/types) ─────────────────────────
const sid = (n: number) => String(n);

export function toUser(u: ApiUser): User {
  return {
    id: sid(u.id),
    name: u.full_name,
    email: u.email,
    role: u.role === 'productor' ? 'producer' : u.role === 'consumidor' ? 'consumer' : 'admin',
    phone: u.phone || undefined,
    address: u.consumer_profile?.default_address || undefined,
    producerId: u.producer_profile ? sid(u.producer_profile.id) : undefined,
    createdAt: u.created_at,
  };
}

export function toProducer(p: ApiProducerProfile): Producer {
  return {
    id: sid(p.id), userId: sid(p.user_id), farmName: p.farm_name, ownerName: p.owner_name || p.farm_name, location: p.location,
    description: p.description, phone: p.phone, deliveryOptions: p.delivery_options.filter((d): d is DeliveryMethod => d === 'pickup' || d === 'delivery'),
    emoji: p.emoji || '🧑‍🌾',
    rating: p.rating_count ? { average: p.rating_average ?? 0, count: p.rating_count } : undefined,
  };
}

export function toProduct(p: ApiProduct): Product {
  return {
    id: sid(p.id), producerId: sid(p.producer_id), name: p.name, description: p.description, category: p.category as CategoryId,
    price: p.price, unit: p.unit as UnitId, presentation: p.presentation, stock: p.stock, status: p.status,
    createdAt: p.created_at, updatedAt: p.updated_at,
  };
}

export function toOrder(o: ApiOrder): Order {
  return {
    id: sid(o.id), number: o.number, consumerId: sid(o.consumer_id), consumerName: o.consumer_name,
    producerId: sid(o.producer_id), producerName: o.producer_name,
    items: o.items.map((i) => ({ productId: sid(i.product_id), name: i.name, category: i.category as CategoryId, unit: i.unit as UnitId, price: i.price, quantity: i.quantity })),
    total: o.total, status: o.status, deliveryMethod: (o.delivery_method === 'delivery' ? 'delivery' : 'pickup'),
    deliveryAddress: o.delivery_address, notes: o.notes, createdAt: o.created_at, updatedAt: o.updated_at,
    history: o.history.map((h) => ({ status: h.status, at: h.at, note: h.note || undefined })),
    rating: o.rating ? { stars: o.rating.stars, comment: o.rating.comment, at: o.rating.at } : undefined,
  };
}

export const toCartLines = (c: ApiCart): CartLine[] => c.items.map((i) => ({ productId: sid(i.product_id), quantity: i.quantity }));

// ─── Operaciones ─────────────────────────────────────────────────────────────
const nid = (id: string) => encodeURIComponent(id);

export interface ProductPayload {
  name: string; description: string; category: string; unit: string; presentation: string; price: number; stock: number; status: ProductStatus;
}

export const api = {
  // Autenticación
  login: (email: string, password: string) => request<ApiToken>('POST', '/auth/login', { email, password }),
  register: (body: { full_name: string; email: string; password: string; role: 'consumidor' | 'productor'; farm_name?: string; location?: string }) =>
    request<ApiToken>('POST', '/auth/register', body),
  logout: () => request<{ message: string }>('POST', '/auth/logout'),
  /** Renueva la sesión: devuelve un token nuevo con la vigencia completa. */
  refresh: () => request<ApiToken>('POST', '/auth/refresh'),
  me: () => request<ApiUser>('GET', '/auth/me'),
  updateMe: (body: { full_name?: string; phone?: string; default_address?: string }) => request<ApiUser>('PATCH', '/auth/me', body),
  changePassword: (current_password: string, new_password: string) => request('PATCH', '/auth/change-password', { current_password, new_password }),

  // Catálogo público
  products: () => request<Page<ApiProduct>>('GET', '/products', undefined, { limit: 500 }),
  producers: () => request<ApiProducerProfile[]>('GET', '/producers'),

  // Productor
  updateProducerProfile: (body: Partial<{ farm_name: string; owner_name: string; location: string; description: string; phone: string; delivery_options: string[] }>) =>
    request<ApiProducerProfile>('PUT', '/producer/profile', body),
  myProducts: () => request<ApiProduct[]>('GET', '/producer/products'),
  createProduct: (body: ProductPayload) => request<ApiProduct>('POST', '/producer/products', body),
  updateProduct: (id: string, body: ProductPayload) => request<ApiProduct>('PUT', `/producer/products/${nid(id)}`, body),
  setProductStock: (id: string, stock: number) => request<ApiProduct>('PATCH', `/producer/products/${nid(id)}/stock`, { stock }),
  setProductStatus: (id: string, status: ProductStatus) => request<ApiProduct>('PATCH', `/producer/products/${nid(id)}/status`, { status }),
  receivedOrders: () => request<ApiOrder[]>('GET', '/producer/orders'),
  acceptOrder: (id: string) => request<ApiOrder>('POST', `/producer/orders/${nid(id)}/accept`),
  rejectOrder: (id: string, reason = '') => request<ApiOrder>('POST', `/producer/orders/${nid(id)}/reject`, { reason }),
  setOrderStatus: (id: string, status: OrderStatus) => request<ApiOrder>('PATCH', `/producer/orders/${nid(id)}/status`, { status }),

  // Consumidor
  cart: () => request<ApiCart>('GET', '/cart'),
  setCartQuantity: (productId: string, quantity: number) => request<ApiCart>('PUT', `/cart/items/${nid(productId)}`, { quantity }),
  checkout: (body: { delivery_method: DeliveryMethod; delivery_address: string; notes: string; checkout_key: string }) =>
    request<ApiOrder[]>('POST', '/orders/checkout', body),
  myOrders: () => request<ApiOrder[]>('GET', '/orders'),
  cancelOrder: (id: string) => request<ApiOrder>('POST', `/orders/${nid(id)}/cancel`),
  rateOrder: (id: string, stars: number, comment: string) => request<ApiOrder>('POST', `/orders/${nid(id)}/rating`, { stars, comment }),
};
