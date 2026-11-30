import { getCategory } from '../constants/catalog';
import type { CategoryId, Db, Order, Product } from '../types';
import { normalizeText } from '../utils/format';

export type SortKey = 'recent' | 'priceAsc' | 'priceDesc' | 'name';

export interface CatalogFilters {
  query?: string;
  category?: CategoryId | 'all';
  producerId?: string | 'all';
  onlyAvailable?: boolean;
  sort?: SortKey;
}

export const publishedProducts = (db: Db): Product[] => db.products.filter((p) => p.status === 'published');

export function searchProducts(db: Db, f: CatalogFilters): Product[] {
  const tokens = normalizeText(f.query ?? '').split(/\s+/).filter(Boolean);
  let list = publishedProducts(db).filter((p) => {
    if (f.category && f.category !== 'all' && p.category !== f.category) return false;
    if (f.producerId && f.producerId !== 'all' && p.producerId !== f.producerId) return false;
    if (f.onlyAvailable && p.stock <= 0) return false;
    if (tokens.length) {
      const farm = db.producers.find((x) => x.id === p.producerId)?.farmName ?? '';
      const hay = normalizeText(`${p.name} ${p.description} ${farm} ${getCategory(p.category).label}`);
      if (!tokens.every((t) => hay.includes(t))) return false;
    }
    return true;
  });
  list = [...list];
  switch (f.sort ?? 'recent') {
    case 'priceAsc': list.sort((a, b) => a.price - b.price); break;
    case 'priceDesc': list.sort((a, b) => b.price - a.price); break;
    case 'name': list.sort((a, b) => a.name.localeCompare(b.name, 'es')); break;
    default: list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  return list;
}

const firstWord = (name: string) => normalizeText(name).split(/\s+/)[0] ?? '';

/** Productos parecidos de OTROS productores (misma categoría, unidad y primera palabra), del más barato al más caro. */
export function similarProducts(db: Db, product: Product): Product[] {
  const key = firstWord(product.name);
  return publishedProducts(db)
    .filter(
      (p) =>
        p.id !== product.id &&
        p.producerId !== product.producerId &&
        p.category === product.category &&
        p.unit === product.unit &&
        key.length >= 3 &&
        firstWord(p.name) === key,
    )
    .sort((a, b) => a.price - b.price);
}

export const ordersForConsumer = (db: Db, userId: string): Order[] =>
  db.orders.filter((o) => o.consumerId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export const ordersForProducer = (db: Db, producerId: string): Order[] =>
  db.orders.filter((o) => o.producerId === producerId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

/** Promedio de calificaciones de un productor (null si aún no tiene). */
export function producerRating(db: Db, producerId: string): { average: number; count: number } | null {
  // Con la API, el promedio viene del servidor (incluye calificaciones de todos los consumidores).
  const fromApi = db.producers.find((p) => p.id === producerId)?.rating;
  if (fromApi) return fromApi;
  const rated = db.orders.filter((o) => o.producerId === producerId && o.rating);
  if (rated.length === 0) return null;
  const sum = rated.reduce((s, o) => s + (o.rating?.stars ?? 0), 0);
  return { average: Math.round((sum / rated.length) * 10) / 10, count: rated.length };
}
