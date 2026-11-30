import { allowsDecimals, productEmoji } from '../constants/catalog';
import type { CategoryId, Db, Product, ProductStatus, UnitId } from '../types';
import { genId, normalizeText, round2 } from '../utils/format';
import { fail, ok, type Result } from './result';

export interface ProductInput {
  id?: string;
  name: string;
  description: string;
  category: CategoryId;
  price: number | null;
  unit: UnitId;
  presentation: string;
  stock: number | null;
  status: ProductStatus;
}

const hasMoreThan2Decimals = (n: number) => Math.abs(Math.round(n * 100) / 100 - n) > 1e-9;

/** `others`: los demás productos del mismo productor (para detectar nombres repetidos). */
export function validateProduct(input: ProductInput, others: Product[] = []): Record<string, string> {
  const e: Record<string, string> = {};
  const name = input.name.trim();
  if (name.length < 3) e.name = 'Escribe el nombre del producto (mínimo 3 letras).';
  else if (name.length > 60) e.name = 'El nombre es muy largo (máximo 60 caracteres).';
  else if (!/\p{L}/u.test(name)) e.name = 'El nombre debe incluir letras.';
  else if (others.some((p) => p.id !== input.id && p.unit === input.unit && normalizeText(p.name) === normalizeText(name)))
    e.name = 'Ya tienes un producto con este nombre y esta unidad. Edítalo en lugar de registrarlo otra vez.';

  if (input.price === null || input.price <= 0) e.price = 'Escribe un precio mayor a $0.';
  else if (input.price > 100000) e.price = 'El precio parece demasiado alto. Revísalo.';
  else if (hasMoreThan2Decimals(input.price)) e.price = 'Usa máximo 2 decimales (centavos).';

  if (input.stock === null || input.stock < 0) e.stock = 'Escribe la cantidad disponible (puede ser 0).';
  else if (input.stock > 1000000) e.stock = 'La cantidad es demasiado grande. Revísala.';
  else if (!allowsDecimals(input.unit) && !Number.isInteger(input.stock)) e.stock = 'Esta unidad se vende completa: escribe un número entero.';
  else if (hasMoreThan2Decimals(input.stock)) e.stock = 'Usa máximo 2 decimales.';

  if (input.presentation.trim().length > 60) e.presentation = 'La presentación es muy larga (máximo 60 caracteres).';
  if (input.description.trim().length > 300) e.description = 'La descripción es muy larga (máximo 300 caracteres).';
  return e;
}

export function saveProduct(
  db: Db,
  producerId: string,
  input: ProductInput,
  now: Date,
): Result<{ db: Db; product: Product }> {
  const errors = validateProduct(input, db.products.filter((p) => p.producerId === producerId));
  const first = Object.values(errors)[0];
  if (first) return fail(first);
  const iso = now.toISOString();
  const base = {
    name: input.name.trim(),
    description: input.description.trim(),
    category: input.category,
    price: round2(input.price as number),
    unit: input.unit,
    presentation: input.presentation.trim(),
    stock: round2(input.stock as number),
    status: input.status,
  };

  if (input.id) {
    const current = db.products.find((p) => p.id === input.id);
    if (!current) return fail('No encontramos el producto.');
    if (current.producerId !== producerId) return fail('Este producto no pertenece a tu perfil.');
    const product: Product = { ...current, ...base, updatedAt: iso };
    return ok({ db: { ...db, products: db.products.map((p) => (p.id === product.id ? product : p)) }, product });
  }
  const product: Product = { id: genId('pro'), producerId, ...base, createdAt: iso, updatedAt: iso };
  return ok({ db: { ...db, products: [product, ...db.products] }, product });
}

function ownedProduct(db: Db, producerId: string, productId: string): Result<Product> {
  const p = db.products.find((x) => x.id === productId);
  if (!p) return fail('No encontramos el producto.');
  if (p.producerId !== producerId) return fail('Este producto no pertenece a tu perfil.');
  return ok(p);
}

export function setProductStatus(
  db: Db,
  producerId: string,
  productId: string,
  status: ProductStatus,
  now: Date,
): Result<Db> {
  const r = ownedProduct(db, producerId, productId);
  if (!r.ok) return r;
  return ok({
    ...db,
    products: db.products.map((p) => (p.id === productId ? { ...p, status, updatedAt: now.toISOString() } : p)),
  });
}

export function setProductStock(
  db: Db,
  producerId: string,
  productId: string,
  stock: number,
  now: Date,
): Result<Db> {
  const r = ownedProduct(db, producerId, productId);
  if (!r.ok) return r;
  if (stock < 0) return fail('Las existencias no pueden ser negativas.');
  return ok({
    ...db,
    products: db.products.map((p) =>
      p.id === productId ? { ...p, stock: round2(stock), updatedAt: now.toISOString() } : p,
    ),
  });
}

export const emojiFor = (p: Pick<Product, 'name' | 'category'>): string => productEmoji(p.name, p.category);
