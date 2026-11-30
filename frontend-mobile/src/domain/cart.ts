import type { CartLine, Db, Producer, Product } from '../types';
import { round2 } from '../utils/format';

export interface CartLineDetail {
  line: CartLine;
  product: Product;
  producer: Producer;
  subtotal: number;
  /** Se llena si algo cambió desde que se agregó (producto pausado o con menos existencias). */
  problem?: 'unavailable' | 'stock';
}

export const getCart = (db: Db, userId: string): CartLine[] => db.carts[userId] ?? [];

/** Fija la cantidad de un producto. 0 (o menos) lo quita. Nunca excede las existencias. */
export function setCartQuantity(db: Db, userId: string, productId: string, quantity: number): Db {
  const product = db.products.find((p) => p.id === productId);
  const cart = getCart(db, userId);
  const q = product ? Math.min(round2(quantity), product.stock) : 0;
  let next: CartLine[];
  if (q <= 0) next = cart.filter((l) => l.productId !== productId);
  else if (cart.some((l) => l.productId === productId))
    next = cart.map((l) => (l.productId === productId ? { ...l, quantity: q } : l));
  else next = [...cart, { productId, quantity: q }];
  return { ...db, carts: { ...db.carts, [userId]: next } };
}

export function cartDetails(db: Db, userId: string): CartLineDetail[] {
  const out: CartLineDetail[] = [];
  for (const line of getCart(db, userId)) {
    const product = db.products.find((p) => p.id === line.productId);
    const producer = product && db.producers.find((p) => p.id === product.producerId);
    if (!product || !producer) continue;
    let problem: CartLineDetail['problem'];
    if (product.status !== 'published') problem = 'unavailable';
    else if (line.quantity > product.stock) problem = 'stock';
    out.push({ line, product, producer, subtotal: round2(product.price * line.quantity), problem });
  }
  return out;
}

export const cartTotal = (details: CartLineDetail[]): number =>
  round2(details.reduce((sum, d) => sum + d.subtotal, 0));

/** Corrige el carrito: quita productos no disponibles y ajusta cantidades a las existencias. */
export function fixCart(db: Db, userId: string): Db {
  let next = db;
  for (const d of cartDetails(db, userId)) {
    if (d.problem === 'unavailable') next = setCartQuantity(next, userId, d.product.id, 0);
    else if (d.problem === 'stock') next = setCartQuantity(next, userId, d.product.id, d.product.stock);
  }
  return next;
}
