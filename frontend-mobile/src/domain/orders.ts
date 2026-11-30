import { ALLOWED_TRANSITIONS, DELIVERY_METHODS, getUnit, unitName } from '../constants/catalog';
import type { Db, DeliveryMethod, Order, OrderItem, OrderStatus, Product } from '../types';
import { formatQty, genId, round2 } from '../utils/format';
import { cartDetails, cartTotal } from './cart';
import { fail, ok, type Result } from './result';

export interface PlaceOrderInput {
  method: DeliveryMethod;
  address: string;
  notes: string;
}

function restoreStock(products: Product[], items: OrderItem[], now: string): Product[] {
  return products.map((p) => {
    const item = items.find((i) => i.productId === p.id);
    return item ? { ...p, stock: round2(p.stock + item.quantity), updatedAt: now } : p;
  });
}

/** Convierte el carrito en pedidos (uno por productor), descuenta existencias y vacía el carrito. */
export function placeOrder(
  db: Db,
  userId: string,
  input: PlaceOrderInput,
  now: Date,
): Result<{ db: Db; orders: Order[] }> {
  const user = db.users.find((u) => u.id === userId);
  if (!user) return fail('Inicia sesión para hacer un pedido.');
  const details = cartDetails(db, userId);
  if (details.length === 0) return fail('Tu carrito está vacío.');

  for (const d of details) {
    if (d.problem === 'unavailable') return fail(`"${d.product.name}" ya no está disponible. Quítalo del carrito.`);
    if (d.problem === 'stock')
      return fail(
        `Solo quedan ${formatQty(d.product.stock)} ${unitName(d.product.unit, d.product.stock)} de "${d.product.name}".`,
      );
  }
  const producers = new Map<string, typeof details>();
  for (const d of details) producers.set(d.producer.id, [...(producers.get(d.producer.id) ?? []), d]);

  for (const group of producers.values()) {
    const producer = group[0].producer;
    if (!producer.deliveryOptions.includes(input.method))
      return fail(`${producer.farmName} no ofrece "${DELIVERY_METHODS[input.method].label}".`);
  }
  if (input.method === 'delivery' && input.address.trim().length < 5)
    return fail('Escribe la dirección de entrega: calle, número y colonia.');

  const iso = now.toISOString();
  let counter = db.orderCounter;
  const orders: Order[] = [];
  for (const group of producers.values()) {
    counter += 1;
    const items: OrderItem[] = group.map((d) => ({
      productId: d.product.id,
      name: d.product.name,
      category: d.product.category,
      unit: d.product.unit,
      price: d.product.price,
      quantity: d.line.quantity,
    }));
    orders.push({
      id: genId('ord'),
      number: `CJ-${String(counter).padStart(4, '0')}`,
      consumerId: user.id,
      consumerName: user.name,
      producerId: group[0].producer.id,
      producerName: group[0].producer.farmName,
      items,
      total: cartTotal(group),
      status: 'pending',
      deliveryMethod: input.method,
      deliveryAddress: input.method === 'delivery' ? input.address.trim() : '',
      notes: input.notes.trim(),
      createdAt: iso,
      updatedAt: iso,
      history: [{ status: 'pending', at: iso }],
    });
  }

  const products = db.products.map((p) => {
    const d = details.find((x) => x.product.id === p.id);
    return d ? { ...p, stock: round2(p.stock - d.line.quantity), updatedAt: iso } : p;
  });

  return ok({
    db: {
      ...db,
      products,
      orders: [...orders, ...db.orders],
      carts: { ...db.carts, [userId]: [] },
      orderCounter: counter,
    },
    orders,
  });
}

/** El productor cambia el estado de un pedido suyo siguiendo el flujo permitido. */
export function updateOrderStatus(
  db: Db,
  orderId: string,
  status: OrderStatus,
  producerId: string,
  now: Date,
): Result<Db> {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) return fail('No encontramos el pedido.');
  if (order.producerId !== producerId) return fail('Este pedido no pertenece a tu perfil de productor.');
  if (!ALLOWED_TRANSITIONS[order.status].includes(status)) return fail('Ese cambio de estado no es posible.');
  return ok(applyStatus(db, order, status, now));
}

/** El consumidor cancela un pedido que aún está pendiente. */
export function cancelOrder(db: Db, orderId: string, consumerId: string, now: Date): Result<Db> {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) return fail('No encontramos el pedido.');
  if (order.consumerId !== consumerId) return fail('Este pedido no es tuyo.');
  if (order.status !== 'pending') return fail('Solo puedes cancelar pedidos que aún no han sido aceptados.');
  return ok(applyStatus(db, order, 'cancelled', now));
}

function applyStatus(db: Db, order: Order, status: OrderStatus, now: Date): Db {
  const iso = now.toISOString();
  const releases = status === 'rejected' || status === 'cancelled';
  return {
    ...db,
    products: releases ? restoreStock(db.products, order.items, iso) : db.products,
    orders: db.orders.map((o) =>
      o.id === order.id ? { ...o, status, updatedAt: iso, history: [...o.history, { status, at: iso }] } : o,
    ),
  };
}

export const orderQuantityLabel = (item: OrderItem): string =>
  `${formatQty(item.quantity)} ${item.unit === 'kg' ? 'kg' : unitName(item.unit, item.quantity)}`;

export const unitStep = (unit: OrderItem['unit']) => getUnit(unit).step;

/** El consumidor califica un pedido ya entregado (1 a 5 estrellas, comentario opcional). Una sola vez. */
export function rateOrder(db: Db, orderId: string, consumerId: string, stars: number, comment: string, now: Date): Result<Db> {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) return fail('No encontramos el pedido.');
  if (order.consumerId !== consumerId) return fail('Este pedido no es tuyo.');
  if (order.status !== 'delivered') return fail('Podrás calificar el pedido cuando sea entregado.');
  if (order.rating) return fail('Ya calificaste este pedido.');
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return fail('Elige de 1 a 5 estrellas.');
  const rating = { stars, comment: comment.trim(), at: now.toISOString() };
  return ok({ ...db, orders: db.orders.map((o) => (o.id === orderId ? { ...o, rating } : o)) });
}
