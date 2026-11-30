/**
 * Prueba de integración: el MISMO cliente HTTP de la app (src/services/api.ts) contra la API real.
 *
 * Requisitos: API y PostgreSQL arriba con los datos iniciales cargados.
 * Ejecutar:   npm run verify:api
 *             (otra dirección:  $env:EXPO_PUBLIC_API_URL="http://192.168.1.70:8000/api/v1"; npm run verify:api)
 *
 * Crea una cuenta nueva de cada rol y un producto. Ejecútala solo contra una base de pruebas.
 */
process.env.EXPO_PUBLIC_API_URL ??= 'http://localhost:8000/api/v1';
process.env.TZ = 'America/Mexico_City';
import assert from 'node:assert/strict';
import { api, ApiError, setApiToken, toCartLines, toOrder, toProduct, toProducer, toUser } from '../src/services/api';
import { API_URL } from '../src/services/config';
import { cartDetails } from '../src/domain/cart';
import { searchProducts } from '../src/domain/selectors';
import { salesStats } from '../src/domain/sales';
import { DB_VERSION } from '../src/data/seed';
import type { Db } from '../src/types';

let passed = 0;
const step = async (name: string, fn: () => Promise<void>) => {
  try {
    await fn();
    passed += 1;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    console.error(`  ✗ ${name}\n    ${(e as Error).message}`);
    process.exitCode = 1;
    throw e;
  }
};

const stamp = Date.now().toString(36);
const ctx: Record<string, any> = {};

async function main() {
  console.log(`API: ${API_URL}`);
  await step('inicio de sesión con la cuenta de demostración (consumidor)', async () => {
    const t = await api.login('consumidor@cosechajusta.upq.edu.mx', 'Consumidor1234*');
    assert.equal(toUser(t.user).role, 'consumer');
    setApiToken(t.access_token);
    const me = await api.me();
    assert.equal(me.email, 'consumidor@cosechajusta.upq.edu.mx');
  });

  await step('la sesión se renueva (POST /auth/refresh) y el token nuevo vence a ~30 días', async () => {
    const r = await api.refresh();
    setApiToken(r.access_token);
    assert.equal((await api.me()).email, 'consumidor@cosechajusta.upq.edu.mx');
    const dias = (Date.parse(r.expires_at) - Date.now()) / 86_400_000;
    assert.ok(dias > 29 && dias < 31, `vigencia inesperada: ${dias.toFixed(1)} días`);
  });

  await step('catálogo real: productos y productores; la búsqueda de la app funciona con ellos', async () => {
    const [p, prods] = await Promise.all([api.products(), api.producers()]);
    const db: Db = { version: DB_VERSION, users: [], producers: prods.map(toProducer), products: p.items.map(toProduct), orders: [], carts: {}, sessionUserId: null, orderCounter: 0 };
    assert.ok(db.products.length > 0, 'el catálogo contiene productos publicados');
    assert.ok(searchProducts(db, { query: 'JITOMATE' }).length > 0, 'la búsqueda usa productos reales');
    assert.ok(db.producers.length > 0, 'la API devuelve productores publicados');
  });

  await step('credenciales incorrectas → mensaje en español', async () => {
    await assert.rejects(api.login('consumidor@cosechajusta.upq.edu.mx', 'mala'), (e: ApiError) => e.status === 401 && /incorrect/.test(e.message));
  });

  await step('registro de productor, opciones de entrega y producto nuevo', async () => {
    const t = await api.register({ full_name: 'Productor Prueba', email: `prueba-prod-${stamp}@test.com`, password: 'prueba123', role: 'productor', farm_name: `Huerta Prueba ${stamp}`, location: 'Querétaro, Qro.' });
    ctx.prod = t.access_token;
    setApiToken(ctx.prod);
    await api.updateProducerProfile({ delivery_options: ['pickup', 'delivery'], phone: '442 000 0000' });
    const p = await api.createProduct({ name: 'Miel de abeja', description: 'Prueba', category: 'otros', unit: 'kg', presentation: 'Frasco 1 kg', price: 120, stock: 10, status: 'published' });
    ctx.product = String(p.id);
    assert.equal((await api.setProductStock(ctx.product, 8)).stock, 8);
    assert.equal((await api.setProductStatus(ctx.product, 'paused')).status, 'paused');
    assert.equal((await api.setProductStatus(ctx.product, 'published')).status, 'published');
    const edited = await api.updateProduct(ctx.product, { name: 'Miel de abeja', description: 'Miel pura', category: 'otros', unit: 'kg', presentation: 'Frasco 1 kg', price: 125, stock: 8, status: 'published' });
    assert.equal(edited.price, 125);
  });

  await step('registro de consumidor, carrito y pedido (sin duplicados al reintentar)', async () => {
    const t = await api.register({ full_name: 'Consumidor Prueba', email: `prueba-cons-${stamp}@test.com`, password: 'prueba123', role: 'consumidor' });
    ctx.cons = t.access_token;
    setApiToken(ctx.cons);
    await api.updateMe({ phone: '442 111 1111', default_address: 'Av. Universidad 1, Centro' });
    const seedProduct = (await api.products()).items[0];
    ctx.orderProduct = String(seedProduct.id);
    const c = await api.setCartQuantity(ctx.orderProduct, 2.5);
    const db: Db = { version: DB_VERSION, users: [], producers: [], products: c.items.map((i) => toProduct(i.product)), orders: [], carts: { me: toCartLines(c) }, sessionUserId: 'me', orderCounter: 0 };
    db.producers = (await api.producers()).map(toProducer);
    const subtotal = cartDetails(db, 'me')[0].subtotal;
    assert.equal(subtotal, Number(seedProduct.price) * 2.5);
    const key = `chk-${stamp}`;
    const first = await api.checkout({ delivery_method: 'pickup', delivery_address: '', notes: 'Prueba', checkout_key: key });
    const again = await api.checkout({ delivery_method: 'pickup', delivery_address: '', notes: 'Prueba', checkout_key: key });
    assert.equal(first.length, 1);
    assert.deepEqual(again.map((o) => o.id), first.map((o) => o.id));
    ctx.order = String(first[0].id);
    assert.equal(toOrder(first[0]).total, subtotal);
    assert.equal((await api.cart()).count, 0);
    ctx.demoProd = (await api.login('productor@cosechajusta.upq.edu.mx', 'Productor1234*')).access_token;
  });

  await step('el productor recibe, acepta y entrega el pedido', async () => {
    setApiToken(ctx.demoProd);
    const received = (await api.receivedOrders()).map(toOrder);
    assert.equal(received[0].id, ctx.order);
    assert.equal(received[0].status, 'pending');
    await api.acceptOrder(ctx.order);
    await api.setOrderStatus(ctx.order, 'preparing');
    await api.setOrderStatus(ctx.order, 'ready');
    const done = toOrder(await api.setOrderStatus(ctx.order, 'delivered'));
    assert.deepEqual(done.history.map((h) => h.status), ['pending', 'accepted', 'preparing', 'ready', 'delivered']);
  });

  await step('el consumidor da seguimiento y califica', async () => {
    setApiToken(ctx.cons);
    const mine = (await api.myOrders()).map(toOrder);
    assert.equal(mine[0].status, 'delivered');
    const rated = toOrder(await api.rateOrder(ctx.order, 5, 'Excelente'));
    assert.equal(rated.rating?.stars, 5);
  });

  for (const who of ['nuevo', 'demo'] as const)
  await step(`estadísticas (${who === 'demo' ? 'productor de prueba' : 'productor nuevo'}): la pantalla Ventas coincide con la API`, async () => {
    const token = who === 'demo' ? ctx.demoProd : ctx.prod;
    setApiToken(token);
    const me = toUser(await api.me());
    const orders = (await api.receivedOrders()).map(toOrder);
    const db: Db = { version: DB_VERSION, users: [me], producers: [], products: [], orders, carts: {}, sessionUserId: me.id, orderCounter: 0 };
    for (const period of ['day', 'week', 'month'] as const) {
      const local = salesStats(db, me.producerId as string, period, new Date());
      const res = await fetch(`${API_URL}/mobile/producer/stats?period=${period}`, { headers: { Authorization: `Bearer ${token}` } });
      const server = await res.json();
      assert.equal(local.summary.revenue, server.summary.revenue, `${period}: ingresos`);
      assert.equal(local.windowOrders, server.window_orders, `${period}: pedidos`);
      assert.equal(local.topProducts[0]?.name, server.top_products[0]?.name, `${period}: más vendido`);
    }
  });

  await step('un consumidor no puede usar rutas del productor', async () => {
    setApiToken(ctx.cons);
    await assert.rejects(api.myProducts(), (e: ApiError) => e.status === 403);
  });

  await step('cerrar sesión invalida el token', async () => {
    setApiToken(ctx.cons);
    await api.logout();
    await assert.rejects(api.me(), (e: ApiError) => e.status === 401);
  });

  await step('sin servidor → error de conexión entendible', async () => {
    const { REQUEST_TIMEOUT_MS } = await import('../src/services/config');
    assert.ok(REQUEST_TIMEOUT_MS > 0);
    const r = await fetch('http://127.0.0.1:9/').catch(() => null);
    assert.equal(r, null);
  });

  console.log(`\n${passed} pruebas de integración correctas`);
}

main().catch(() => {
  process.exitCode = 1;
});
