/** Modelos de dominio. Reflejan las entidades que expondrá la API (FastAPI) y la base (PostgreSQL). */

export type Role = 'consumer' | 'producer' | 'admin'; // `admin`: rol del sistema general (web Laravel), sin UI móvil.
export type CategoryId = 'frutas' | 'verduras' | 'cereales' | 'carne' | 'lacteos' | 'huevos' | 'otros';
export type UnitId = 'kg' | 'litro' | 'pieza' | 'docena' | 'paquete' | 'manojo';
export type DeliveryMethod = 'pickup' | 'delivery';
export type ProductStatus = 'published' | 'paused';
export type OrderStatus =
  | 'pending'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'delivered'
  | 'rejected'
  | 'cancelled';

export interface User {
  id: string;
  name: string;
  email: string;
  /**
   * Solo lo usa la lógica de demostración y las pruebas de `src/domain` (sin servidor).
   * Con la API, la contraseña nunca se guarda en el teléfono: se valida en el servidor (hash bcrypt + JWT).
   */
  password?: string;
  role: Role;
  phone?: string;
  address?: string;
  producerId?: string;
  createdAt: string;
}

export interface Producer {
  id: string;
  userId: string;
  farmName: string;
  ownerName: string;
  location: string;
  description: string;
  phone: string;
  deliveryOptions: DeliveryMethod[];
  emoji: string;
  /** Promedio de calificaciones calculado por la API con TODOS los pedidos del productor. */
  rating?: { average: number; count: number };
}

export interface Product {
  id: string;
  producerId: string;
  name: string;
  description: string;
  category: CategoryId;
  price: number; // MXN por unidad de venta
  unit: UnitId;
  presentation: string; // ej. "Botella de 1 L", "Charola de 30 piezas"
  stock: number;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CartLine {
  productId: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  category: CategoryId;
  unit: UnitId;
  price: number; // precio al momento del pedido
  quantity: number;
}

export interface OrderEvent {
  status: OrderStatus;
  at: string;
  note?: string;
}

export interface OrderRating {
  stars: number; // 1 a 5
  comment: string;
  at: string;
}

export interface Order {
  id: string;
  number: string; // CJ-0001
  consumerId: string;
  consumerName: string;
  producerId: string;
  producerName: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  history: OrderEvent[];
  rating?: OrderRating;
}

export interface Db {
  version: 1;
  users: User[];
  producers: Producer[];
  products: Product[];
  orders: Order[];
  carts: Record<string, CartLine[]>;
  sessionUserId: string | null;
  orderCounter: number;
}
