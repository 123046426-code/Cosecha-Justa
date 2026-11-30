import { ACTIVE_STATUSES } from '../constants/catalog';
import type { Db } from '../types';
import { round2 } from '../utils/format';
import { ordersForProducer } from './selectors';

export interface ProducerStats {
  deliveredRevenue: number;
  deliveredCount: number;
  inProgressRevenue: number;
  inProgressCount: number;
  pendingCount: number;
  publishedCount: number;
  pausedCount: number;
  outOfStockCount: number;
  topProducts: { name: string; unit: string; quantity: number; revenue: number }[];
}

export function producerStats(db: Db, producerId: string): ProducerStats {
  const orders = ordersForProducer(db, producerId);
  const delivered = orders.filter((o) => o.status === 'delivered');
  const inProgress = orders.filter((o) => ACTIVE_STATUSES.includes(o.status) && o.status !== 'pending');
  const sold = orders.filter((o) => o.status === 'delivered' || inProgress.includes(o));
  const mine = db.products.filter((p) => p.producerId === producerId);

  const byProduct = new Map<string, { name: string; unit: string; quantity: number; revenue: number }>();
  for (const o of sold)
    for (const i of o.items) {
      const cur = byProduct.get(i.productId) ?? { name: i.name, unit: i.unit, quantity: 0, revenue: 0 };
      cur.quantity = round2(cur.quantity + i.quantity);
      cur.revenue = round2(cur.revenue + i.price * i.quantity);
      byProduct.set(i.productId, cur);
    }

  return {
    deliveredRevenue: round2(delivered.reduce((s, o) => s + o.total, 0)),
    deliveredCount: delivered.length,
    inProgressRevenue: round2(inProgress.reduce((s, o) => s + o.total, 0)),
    inProgressCount: inProgress.length,
    pendingCount: orders.filter((o) => o.status === 'pending').length,
    publishedCount: mine.filter((p) => p.status === 'published').length,
    pausedCount: mine.filter((p) => p.status === 'paused').length,
    outOfStockCount: mine.filter((p) => p.status === 'published' && p.stock <= 0).length,
    topProducts: [...byProduct.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 3),
  };
}
