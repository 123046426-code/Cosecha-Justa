import type { Db, Producer, User } from '../types';
import { genId, isValidEmail, isValidPhone } from '../utils/format';
import { fail, ok, type Result } from './result';

const normEmail = (e: string) => e.trim().toLowerCase();

export function login(db: Db, email: string, password: string): Result<Db> {
  const user = db.users.find((u) => u.email === normEmail(email));
  if (!user || user.password !== password) return fail('Correo o contraseña incorrectos.');
  return ok({ ...db, sessionUserId: user.id });
}

export function logout(db: Db): Db {
  return { ...db, sessionUserId: null };
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: 'consumer' | 'producer';
  farmName?: string;
  location?: string;
}

export function validateRegister(input: RegisterInput, db: Db): Record<string, string> {
  const e: Record<string, string> = {};
  if (input.name.trim().length < 2) e.name = 'Escribe tu nombre completo.';
  if (!isValidEmail(input.email)) e.email = 'Escribe un correo válido, por ejemplo nombre@correo.com.';
  else if (db.users.some((u) => u.email === normEmail(input.email)))
    e.email = 'Ya existe una cuenta con este correo.';
  if (input.password.length < 6) e.password = 'La contraseña debe tener al menos 6 caracteres.';
  if (input.role === 'producer') {
    if ((input.farmName ?? '').trim().length < 3) e.farmName = 'Escribe el nombre de tu rancho, granja o huerta.';
    if ((input.location ?? '').trim().length < 2) e.location = 'Escribe tu municipio o localidad.';
  }
  return e;
}

export function register(db: Db, input: RegisterInput, now: Date): Result<Db> {
  const errors = validateRegister(input, db);
  const first = Object.values(errors)[0];
  if (first) return fail(first);

  const iso = now.toISOString();
  const userId = genId('usr');
  const user: User = {
    id: userId,
    name: input.name.trim(),
    email: normEmail(input.email),
    password: input.password,
    role: input.role,
    createdAt: iso,
  };
  const producers: Producer[] = [...db.producers];
  if (input.role === 'producer') {
    const producerId = genId('prd');
    user.producerId = producerId;
    producers.push({
      id: producerId,
      userId,
      farmName: (input.farmName ?? '').trim(),
      ownerName: user.name,
      location: (input.location ?? '').trim(),
      description: '',
      phone: '',
      deliveryOptions: ['pickup'],
      emoji: '🧑‍🌾',
    });
  }
  return ok({ ...db, users: [...db.users, user], producers, sessionUserId: userId });
}

export function validateUserProfile(p: Partial<Pick<User, 'name' | 'phone' | 'address'>>): Record<string, string> {
  const e: Record<string, string> = {};
  if (p.name !== undefined && p.name.trim().length < 2) e.name = 'Escribe tu nombre (mínimo 2 letras).';
  if (p.phone && p.phone.trim() && !isValidPhone(p.phone)) e.phone = 'El teléfono debe tener 10 dígitos.';
  if (p.address && p.address.trim() && p.address.trim().length < 5) e.address = 'Escribe la dirección completa: calle, número y colonia.';
  return e;
}

export function validateProducerProfile(
  p: Partial<Pick<Producer, 'farmName' | 'ownerName' | 'location' | 'description' | 'phone' | 'deliveryOptions'>>,
): Record<string, string> {
  const e: Record<string, string> = {};
  if (p.farmName !== undefined && p.farmName.trim().length < 3) e.farmName = 'El nombre del rancho o granja debe tener al menos 3 caracteres.';
  if (p.ownerName !== undefined && p.ownerName.trim() && p.ownerName.trim().length < 2) e.ownerName = 'Escribe el nombre del productor.';
  if (p.location !== undefined && p.location.trim().length < 2) e.location = 'Escribe tu municipio o localidad.';
  if (p.phone && p.phone.trim() && !isValidPhone(p.phone)) e.phone = 'El teléfono debe tener 10 dígitos.';
  if (p.deliveryOptions !== undefined && p.deliveryOptions.length === 0) e.deliveryOptions = 'Elige al menos una opción de entrega.';
  return e;
}

export function updateUserProfile(
  db: Db,
  userId: string,
  patch: Partial<Pick<User, 'name' | 'phone' | 'address'>>,
): Result<Db> {
  const first = Object.values(validateUserProfile(patch))[0];
  if (first) return fail(first);
  return ok({
    ...db,
    users: db.users.map((u) => (u.id === userId ? { ...u, ...patch, name: (patch.name ?? u.name).trim() } : u)),
  });
}

export function updateProducerProfile(
  db: Db,
  producerId: string,
  patch: Partial<Pick<Producer, 'farmName' | 'ownerName' | 'location' | 'description' | 'phone' | 'deliveryOptions'>>,
): Result<Db> {
  const first = Object.values(validateProducerProfile(patch))[0];
  if (first) return fail(first);
  const producers = db.producers.map((p) => (p.id === producerId ? { ...p, ...patch } : p));
  return ok({ ...db, producers });
}
