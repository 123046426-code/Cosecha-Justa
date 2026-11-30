import type { Db, Order } from '../types';
import { round2 } from '../utils/format';
import { ordersForProducer } from './selectors';

/**
 * Ventas del productor (lógica pura, sin pantallas).
 *
 * Criterio único en toda la app:
 *  · "Venta" = pedido ENTREGADO. Su fecha es la del paso "Entregado" del seguimiento.
 *  · "Por entregar" = pedido aceptado, en preparación o listo (todavía no cuenta como venta).
 *  · Pendientes, rechazados y cancelados no suman a las ventas.
 * Las fechas se agrupan con la hora local del dispositivo; la semana empieza en lunes.
 */

export type Period = 'day' | 'week' | 'month';
export type HistoryFilter = 'delivered' | 'active' | 'closed';

export const HISTORY_STATUSES: Record<HistoryFilter, Order['status'][]> = {
  delivered: ['delivered'],
  active: ['accepted', 'preparing', 'ready'],
  closed: ['rejected', 'cancelled'],
};

/** Fecha en la que se concretó la venta (entrega); si falta el registro, la última actualización. */
export const saleDate = (o: Order): string => o.history.find((h) => h.status === 'delivered')?.at ?? o.updatedAt;

/** Fecha que se muestra en el historial según el estado del pedido. */
export const historyDate = (o: Order): string => (o.status === 'delivered' ? saleDate(o) : o.updatedAt);

// ─── Fechas ──────────────────────────────────────────────────────────────────
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const startOfWeek = (d: Date) => addDays(startOfDay(d), -((d.getDay() + 6) % 7)); // lunes
const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const addMonths = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1);

const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

/** Cuántos periodos muestra la gráfica de cada tipo. */
export const BUCKET_COUNT: Record<Period, number> = { day: 7, week: 6, month: 6 };

export const PERIOD_TEXT: Record<Period, { chip: string; chart: string; current: string; previous: string }> = {
  day: { chip: 'Por día', chart: 'Ventas por día · últimos 7 días', current: 'Hoy', previous: 'ayer' },
  week: { chip: 'Por semana', chart: 'Ventas por semana · últimas 6 semanas', current: 'Esta semana', previous: 'la semana pasada' },
  month: { chip: 'Por mes', chart: 'Ventas por mes · últimos 6 meses', current: 'Este mes', previous: 'el mes pasado' },
};

function periodStart(period: Period, d: Date): Date {
  return period === 'day' ? startOfDay(d) : period === 'week' ? startOfWeek(d) : startOfMonth(d);
}
function shift(period: Period, d: Date, n: number): Date {
  return period === 'day' ? addDays(d, n) : period === 'week' ? addDays(d, 7 * n) : addMonths(d, n);
}
function bucketLabel(period: Period, start: Date, isCurrent: boolean): string {
  if (period === 'day') return isCurrent ? 'Hoy' : DAYS[start.getDay()];
  if (period === 'week') return isCurrent ? 'Esta' : `${start.getDate()} ${MONTHS[start.getMonth()].toLowerCase()}`;
  return MONTHS[start.getMonth()];
}

// ─── Historial ───────────────────────────────────────────────────────────────
export interface HistoryCounts { delivered: number; active: number; closed: number }

export function historyCounts(db: Db, producerId: string): HistoryCounts {
  const orders = ordersForProducer(db, producerId);
  const n = (f: HistoryFilter) => orders.filter((o) => HISTORY_STATUSES[f].includes(o.status)).length;
  return { delivered: n('delivered'), active: n('active'), closed: n('closed') };
}

/** Pedidos del filtro, del más reciente al más antiguo. */
export function historyOrders(db: Db, producerId: string, filter: HistoryFilter): Order[] {
  return ordersForProducer(db, producerId)
    .filter((o) => HISTORY_STATUSES[filter].includes(o.status))
    .sort((a, b) => historyDate(b).localeCompare(historyDate(a)));
}

export const ordersTotal = (orders: Order[]): number => round2(orders.reduce((s, o) => s + o.total, 0));

// ─── Resúmenes y estadísticas ────────────────────────────────────────────────
export interface Bucket {
  start: Date;
  label: string;
  revenue: number;
  orders: number;
  isCurrent: boolean;
}

export interface PeriodSummary {
  period: Period;
  revenue: number;
  orders: number;
  previousRevenue: number;
  previousOrders: number;
  /** Variación en % contra el periodo anterior; null si el anterior no tuvo ventas. */
  changePct: number | null;
}

export interface TopProduct { productId: string; name: string; unit: string; quantity: number; revenue: number }

export interface SalesStats {
  period: Period;
  buckets: Bucket[];
  summary: PeriodSummary;
  /** Totales de toda la ventana de la gráfica. */
  windowRevenue: number;
  windowOrders: number;
  averageTicket: number;
  topProducts: TopProduct[];
}

const deliveredOrders = (db: Db, producerId: string): Order[] =>
  ordersForProducer(db, producerId).filter((o) => o.status === 'delivered');

function changePct(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

function sumBetween(orders: Order[], from: Date, to: Date): { revenue: number; orders: number } {
  const inside = orders.filter((o) => {
    const t = new Date(saleDate(o)).getTime();
    return t >= from.getTime() && t < to.getTime();
  });
  return { revenue: ordersTotal(inside), orders: inside.length };
}

/** Resumen del periodo en curso contra el anterior (hoy/ayer, esta semana/la pasada, este mes/el pasado). */
export function periodSummary(db: Db, producerId: string, period: Period, now: Date): PeriodSummary {
  const orders = deliveredOrders(db, producerId);
  const start = periodStart(period, now);
  const prevStart = shift(period, start, -1);
  const cur = sumBetween(orders, start, shift(period, start, 1));
  const prev = sumBetween(orders, prevStart, start);
  return {
    period,
    revenue: cur.revenue,
    orders: cur.orders,
    previousRevenue: prev.revenue,
    previousOrders: prev.orders,
    changePct: changePct(cur.revenue, prev.revenue),
  };
}

export function salesStats(db: Db, producerId: string, period: Period, now: Date): SalesStats {
  const orders = deliveredOrders(db, producerId);
  const currentStart = periodStart(period, now);
  const count = BUCKET_COUNT[period];

  const buckets: Bucket[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const start = shift(period, currentStart, -i);
    const t = sumBetween(orders, start, shift(period, start, 1));
    const isCurrent = i === 0;
    buckets.push({ start, label: bucketLabel(period, start, isCurrent), revenue: t.revenue, orders: t.orders, isCurrent });
  }

  const windowStart = buckets[0].start;
  const windowEnd = shift(period, currentStart, 1);
  const inWindow = orders.filter((o) => {
    const t = new Date(saleDate(o)).getTime();
    return t >= windowStart.getTime() && t < windowEnd.getTime();
  });

  const byProduct = new Map<string, TopProduct>();
  for (const o of inWindow)
    for (const i of o.items) {
      const cur = byProduct.get(i.productId) ?? { productId: i.productId, name: i.name, unit: i.unit, quantity: 0, revenue: 0 };
      cur.quantity = round2(cur.quantity + i.quantity);
      cur.revenue = round2(cur.revenue + i.price * i.quantity);
      byProduct.set(i.productId, cur);
    }

  const windowRevenue = ordersTotal(inWindow);
  return {
    period,
    buckets,
    summary: periodSummary(db, producerId, period, now),
    windowRevenue,
    windowOrders: inWindow.length,
    averageTicket: inWindow.length ? round2(windowRevenue / inWindow.length) : 0,
    topProducts: [...byProduct.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
  };
}
