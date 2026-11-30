export const round2 = (n: number): number => Math.round(n * 100) / 100;

export function formatMoney(n: number): string {
  const [int, dec] = round2(n).toFixed(2).split('.');
  return `$${int.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${dec}`;
}

export function formatQty(n: number): string {
  return String(round2(n));
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function formatDate(iso: string): string {
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${hh}:${mm}`;
}

export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/** Acepta "12.5" y "12,5". Devuelve null si no es un número válido. */
export function parseNumber(text: string): number | null {
  const t = text.trim().replace(',', '.');
  if (!/^(\d+\.?\d*|\.\d+)$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

let counter = 0;
export function genId(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}${counter.toString(36)}${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export const isValidEmail = (s: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());

/** Importe corto para etiquetas de gráfica: $85, $1.2k. */
export function formatMoneyCompact(n: number): string {
  const v = round2(n);
  if (v >= 1000) return `$${String(Math.round(v / 100) / 10).replace(/\.0$/, '')}k`;
  return `$${Math.round(v)}`;
}

/** "Hoy" / "Ayer" / fecha corta, para agrupar el historial. */
export function formatDay(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/**
 * Deja solo lo que cabe en un número: dígitos y un punto decimal (acepta la coma como punto).
 * `maxDecimals` 0 = solo enteros. Sirve para filtrar lo que se escribe en campos de precio y cantidad.
 */
export function sanitizeDecimal(text: string, maxDecimals = 2, maxIntDigits = 6): string {
  const parts = text.replace(/,/g, '.').replace(/[^\d.]/g, '').split('.');
  const int = parts[0].slice(0, maxIntDigits).replace(/^0+(?=\d)/, '');
  if (maxDecimals <= 0 || parts.length === 1) return int;
  return `${int || '0'}.${parts.slice(1).join('').slice(0, maxDecimals)}`;
}

export const phoneDigits = (s: string): string => s.replace(/\D/g, '');

/** Teléfono de 10 dígitos escrito como 442 555 0101 mientras se teclea. */
export function sanitizePhone(text: string): string {
  const d = phoneDigits(text).slice(0, 10);
  return [d.slice(0, 3), d.slice(3, 6), d.slice(6)].filter(Boolean).join(' ');
}

export const isValidPhone = (s: string): boolean => phoneDigits(s).length === 10;
