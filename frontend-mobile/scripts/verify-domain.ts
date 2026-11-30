/**
 * Verificación automática de la lógica de negocio (sin dispositivo).
 * Ejecutar:  npm run verify
 */
process.env.TZ = 'America/Mexico_City'; // las ventas se agrupan por día local: fija la zona para que la prueba sea repetible
import assert from 'node:assert/strict';
import { login, logout, register, updateProducerProfile, updateUserProfile, validateProducerProfile, validateUserProfile } from '../src/domain/auth';
import { cartDetails, cartTotal, fixCart, setCartQuantity } from '../src/domain/cart';
import { cancelOrder, placeOrder, rateOrder, updateOrderStatus } from '../src/domain/orders';
import { saveProduct, setProductStatus, setProductStock, validateProduct, type ProductInput } from '../src/domain/products';
import { ordersForConsumer, ordersForProducer, producerRating, searchProducts, similarProducts } from '../src/domain/selectors';
import { producerStats } from '../src/domain/stats';
import { historyCounts, historyOrders, periodSummary, salesStats } from '../src/domain/sales';
import { createSeedDb, DEMO_CONSUMER, DEMO_PRODUCER } from '../src/data/seed';
import { productEmoji } from '../src/constants/catalog';
import { formatMoney, parseNumber, sanitizeDecimal, sanitizePhone } from '../src/utils/format';

let passed = 0;
const test = (name: string, fn: () => void) => {
  try { fn(); passed += 1; console.log(`  ✓ ${name}`); }
  catch (e) { console.error(`  ✗ ${name}\n    ${(e as Error).message}`); process.exitCode = 1; }
};
const now = new Date('2026-11-27T12:00:00Z');
const seed = () => createSeedDb(now);
const must = <T,>(r: { ok: boolean } & Record<string, any>): T => { assert.ok(r.ok, r.error); return r.value as T; };

console.log('Datos de demostración');
test('productos referencian productores existentes y hay todas las categorías', () => {
  const db = seed();
  assert.ok(db.products.every((p) => db.producers.some((x) => x.id === p.producerId)));
  for (const c of ['carne', 'lacteos', 'huevos', 'frutas', 'verduras', 'cereales']) assert.ok(db.products.some((p) => p.category === c), c);
  assert.ok(!db.products.some((p) => /pescado|pesca|mariscos/i.test(p.name)), 'sin pesca');
  assert.ok(db.users.filter((u) => u.role === 'producer').every((u) => db.producers.some((p) => p.id === u.producerId)));
});
test('el estado serializa y recupera sin pérdida (persistencia local)', () => {
  const db = seed();
  assert.deepEqual(JSON.parse(JSON.stringify(db)), db);
});

console.log('Sesión y registro');
test('login correcto e incorrecto', () => {
  const db = seed();
  assert.equal(must<any>(login(db, DEMO_CONSUMER.email.toUpperCase(), DEMO_CONSUMER.password)).sessionUserId, 'usr-ana');
  assert.equal(login(db, DEMO_CONSUMER.email, 'mala').ok, false);
  assert.equal(logout(must<any>(login(db, DEMO_PRODUCER.email, DEMO_PRODUCER.password))).sessionUserId, null);
});
test('registro de consumidor y de productor (crea perfil de productor)', () => {
  let db = must<any>(register(seed(), { name: 'Eva Soto', email: 'eva@x.com', password: 'abc123', role: 'consumer' }, now));
  assert.equal(db.users.at(-1).role, 'consumer');
  db = must<any>(register(db, { name: 'Pedro Gil', email: 'pedro@x.com', password: 'abc123', role: 'producer', farmName: 'Rancho Gil', location: 'Colón' }, now));
  const u = db.users.at(-1);
  assert.ok(u.producerId && db.producers.some((p: any) => p.id === u.producerId && p.farmName === 'Rancho Gil'));
});
test('registro valida correo repetido, contraseña corta y datos de productor', () => {
  const db = seed();
  assert.equal(register(db, { name: 'A', email: 'x', password: '1', role: 'consumer' }, now).ok, false);
  assert.equal(register(db, { name: 'Ana', email: DEMO_CONSUMER.email, password: '123456', role: 'consumer' }, now).ok, false);
  assert.equal(register(db, { name: 'Ana Dos', email: 'a2@x.com', password: '123456', role: 'producer' }, now).ok, false);
});
test('perfiles se actualizan y validan', () => {
  const db = seed();
  const d1 = must<any>(updateUserProfile(db, 'usr-ana', { phone: '442 555 0999', address: 'Nueva 123, Centro' }));
  assert.equal(d1.users[0].phone, '442 555 0999');
  assert.equal(updateProducerProfile(db, 'prd-pirules', { deliveryOptions: [] }).ok, false);
  assert.equal(must<any>(updateProducerProfile(db, 'prd-pirules', { phone: '4425550001' })).producers[0].phone, '4425550001');
});
test('teléfono: debe tener 10 dígitos (perfil de consumidor y de productor); vacío se permite', () => {
  const db = seed();
  assert.deepEqual(Object.keys(validateUserProfile({ phone: '999' })), ['phone']);
  assert.deepEqual(validateUserProfile({ phone: '' }), {});
  assert.deepEqual(Object.keys(validateProducerProfile({ phone: '12345' })), ['phone']);
  assert.equal(updateUserProfile(db, 'usr-ana', { phone: '999' }).ok, false);
  assert.equal(updateProducerProfile(db, 'prd-pirules', { farmName: 'Ra' }).ok, false);
  assert.deepEqual(Object.keys(validateProducerProfile({ deliveryOptions: [], location: '' })).sort(), ['deliveryOptions', 'location']);
});
test('filtros de escritura: decimales, enteros y teléfono', () => {
  assert.equal(sanitizeDecimal('12,5'), '12.5');
  assert.equal(sanitizeDecimal('1.234'), '1.23');
  assert.equal(sanitizeDecimal('a1b.2.3'), '1.23');
  assert.equal(sanitizeDecimal('007'), '7');
  assert.equal(sanitizeDecimal('.5'), '0.5');
  assert.equal(sanitizeDecimal('3.7', 0), '3'); // unidades enteras: se descarta la fracción
  assert.equal(sanitizeDecimal('12345678'), '123456');
  assert.equal(sanitizePhone('4425550101'), '442 555 0101');
  assert.equal(sanitizePhone('(442) 555-01017777'), '442 555 0101');
  assert.equal(sanitizePhone('44'), '44');
});

console.log('Catálogo');
test('búsqueda ignora acentos y mayúsculas; filtra y ordena', () => {
  const db = seed();
  assert.ok(searchProducts(db, { query: 'QUESO fresco' }).length >= 2);
  assert.ok(searchProducts(db, { query: 'limon' }).some((p) => p.name === 'Limón'));
  const meat = searchProducts(db, { category: 'carne' });
  assert.ok(meat.length >= 4 && meat.every((p) => p.category === 'carne'));
  const asc = searchProducts(db, { category: 'lacteos', sort: 'priceAsc' }).map((p) => p.price);
  assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
  assert.ok(searchProducts(db, { onlyAvailable: true }).every((p) => p.stock > 0));
  assert.ok(!searchProducts(db, {}).some((p) => p.status === 'paused'), 'pausados no aparecen');
  assert.equal(searchProducts(db, { producerId: 'prd-lucia' }).every((p) => p.producerId === 'prd-lucia'), true);
});
test('comparar precios: productos parecidos de otros productores, del más barato', () => {
  const db = seed();
  const q = db.products.find((p) => p.id === 'pro-02')!; // Queso fresco (Pirules)
  const sim = similarProducts(db, q);
  assert.ok(sim.length >= 1 && sim.every((p) => p.producerId !== q.producerId && p.unit === 'kg'));
  const eggs = similarProducts(db, db.products.find((p) => p.id === 'pro-05')!);
  assert.ok(eggs.some((p) => p.name === 'Huevo blanco'));
});
test('emojis por producto', () => {
  assert.equal(productEmoji('Queso Oaxaca', 'lacteos'), '🧀');
  assert.equal(productEmoji('Huevo de rancho', 'huevos'), '🥚');
  assert.equal(productEmoji('Algo raro', 'carne'), '🥩');
});

console.log('Carrito');
test('agregar, cambiar cantidad, tope de existencias y quitar', () => {
  let db = seed();
  db = setCartQuantity(db, 'usr-ana', 'pro-04', 2); // bistec stock 3
  assert.equal(cartDetails(db, 'usr-ana')[0].line.quantity, 2);
  db = setCartQuantity(db, 'usr-ana', 'pro-04', 99);
  assert.equal(cartDetails(db, 'usr-ana')[0].line.quantity, 3, 'tope por existencias');
  db = setCartQuantity(db, 'usr-ana', 'pro-06', 1); // agotado
  assert.equal(cartDetails(db, 'usr-ana').length, 1, 'no agrega agotados');
  db = setCartQuantity(db, 'usr-ana', 'pro-04', 0);
  assert.equal(cartDetails(db, 'usr-ana').length, 0);
});
test('total y carrito por usuario', () => {
  let db = seed();
  db = setCartQuantity(db, 'usr-ana', 'pro-01', 2);
  db = setCartQuantity(db, 'usr-ana', 'pro-03', 1.5);
  assert.equal(cartTotal(cartDetails(db, 'usr-ana')), 44 + 277.5);
  assert.equal(cartDetails(db, 'usr-luis').length, 0);
  assert.equal(formatMoney(1234.5), '$1,234.50');
});
test('fixCart quita pausados y ajusta existencias', () => {
  let db = seed();
  db = setCartQuantity(db, 'usr-ana', 'pro-04', 3);
  db = setCartQuantity(db, 'usr-ana', 'pro-01', 1);
  db = must<any>(setProductStock(db, 'prd-pirules', 'pro-04', 1, now));
  db = must<any>(setProductStatus(db, 'prd-pirules', 'pro-01', 'paused', now));
  const probs = cartDetails(db, 'usr-ana').map((d) => d.problem).sort();
  assert.deepEqual(probs, ['stock', 'unavailable']);
  const fixed = fixCart(db, 'usr-ana');
  const d = cartDetails(fixed, 'usr-ana');
  assert.equal(d.length, 1);
  assert.equal(d[0].line.quantity, 1);
  assert.equal(d[0].problem, undefined);
});

console.log('Pedidos');
test('un carrito con 2 productores genera 2 pedidos, descuenta existencias y vacía el carrito', () => {
  let db = seed();
  db = setCartQuantity(db, 'usr-ana', 'pro-01', 2);   // Pirules
  db = setCartQuantity(db, 'usr-ana', 'pro-15', 3);   // Naranjal
  const stockBefore = db.products.find((p) => p.id === 'pro-01')!.stock;
  const r = must<{ db: any; orders: any[] }>(placeOrder(db, 'usr-ana', { method: 'pickup', address: '', notes: 'Gracias' }, now));
  assert.equal(r.orders.length, 2);
  assert.deepEqual(r.orders.map((o) => o.number), ['CJ-0016', 'CJ-0017']);
  assert.ok(r.orders.every((o) => o.status === 'pending' && o.history.length === 1));
  assert.equal(r.db.products.find((p: any) => p.id === 'pro-01').stock, stockBefore - 2);
  assert.equal(r.db.carts['usr-ana'].length, 0);
  assert.equal(r.orders[0].total, 44);
  assert.equal(ordersForConsumer(r.db, 'usr-ana').length, 10);
  assert.ok(ordersForProducer(r.db, 'prd-naranjal').some((o) => o.id === r.orders[1].id), 'el productor lo ve');
});
test('validaciones: carrito vacío, domicilio sin dirección, entrega no ofrecida, existencias', () => {
  const db = seed();
  assert.equal(placeOrder(db, 'usr-ana', { method: 'pickup', address: '', notes: '' }, now).ok, false);
  const d1 = setCartQuantity(db, 'usr-ana', 'pro-01', 1);
  assert.equal(placeOrder(d1, 'usr-ana', { method: 'delivery', address: '', notes: '' }, now).ok, false);
  assert.equal(placeOrder(d1, 'usr-ana', { method: 'delivery', address: 'Calle 1 #2', notes: '' }, now).ok, true);
  const d2 = setCartQuantity(db, 'usr-ana', 'pro-14', 1); // Santa Lucía solo recoger
  const r2 = placeOrder(d2, 'usr-ana', { method: 'delivery', address: 'Calle 1 #2', notes: '' }, now);
  assert.equal(r2.ok, false);
  const d3 = setCartQuantity(db, 'usr-ana', 'pro-04', 3);
  const d4 = must<any>(setProductStock(d3, 'prd-pirules', 'pro-04', 1, now));
  assert.equal(placeOrder(d4, 'usr-ana', { method: 'pickup', address: '', notes: '' }, now).ok, false);
});
test('flujo completo del productor: pendiente → aceptado → preparación → listo → entregado', () => {
  let db = seed();
  const id = 'ord-seed-2';
  for (const s of ['accepted', 'preparing', 'ready', 'delivered'] as const) db = must<any>(updateOrderStatus(db, id, s, 'prd-pirules', now));
  const o = db.orders.find((x: any) => x.id === id) as any;
  assert.equal(o.status, 'delivered');
  assert.deepEqual(o.history.map((h: any) => h.status), ['pending', 'accepted', 'preparing', 'ready', 'delivered']);
});
test('transiciones inválidas y permisos', () => {
  const db = seed();
  assert.equal(updateOrderStatus(db, 'ord-seed-2', 'delivered', 'prd-pirules', now).ok, false, 'saltar pasos');
  assert.equal(updateOrderStatus(db, 'ord-seed-2', 'accepted', 'prd-esperanza', now).ok, false, 'otro productor');
  assert.equal(updateOrderStatus(db, 'ord-seed-1', 'preparing', 'prd-pirules', now).ok, false, 'ya entregado');
});
test('rechazar devuelve existencias', () => {
  let db = seed();
  db = setCartQuantity(db, 'usr-ana', 'pro-01', 4);
  const r = must<{ db: any; orders: any[] }>(placeOrder(db, 'usr-ana', { method: 'pickup', address: '', notes: '' }, now));
  const before = r.db.products.find((p: any) => p.id === 'pro-01').stock;
  const db2 = must<any>(updateOrderStatus(r.db, r.orders[0].id, 'rejected', 'prd-pirules', now));
  assert.equal(db2.products.find((p: any) => p.id === 'pro-01').stock, before + 4);
  assert.equal(db2.orders.find((o: any) => o.id === r.orders[0].id).status, 'rejected');
});
test('el consumidor cancela solo pedidos pendientes y se devuelven existencias', () => {
  let db = seed();
  const stock = db.products.find((p) => p.id === 'pro-05')!.stock;
  assert.equal(cancelOrder(db, 'ord-seed-3', 'usr-ana', now).ok, false, 'ya listo');
  assert.equal(cancelOrder(db, 'ord-seed-2', 'usr-luis', now).ok, false, 'no es suyo');
  db = must<any>(cancelOrder(db, 'ord-seed-2', 'usr-ana', now));
  assert.equal(db.orders.find((o: any) => o.id === 'ord-seed-2')!.status, 'cancelled');
  assert.equal(db.products.find((p: any) => p.id === 'pro-05')!.stock, stock + 1);
});

test('calificación: solo pedidos entregados, una vez, de 1 a 5, y promedio del productor', () => {
  let db = seed();
  assert.equal(rateOrder(db, 'ord-seed-2', 'usr-ana', 5, '', now).ok, false, 'pendiente');
  assert.equal(rateOrder(db, 'ord-seed-1', 'usr-ana', 3, '', now).ok, false, 'ya calificado');
  for (const s of ['accepted', 'preparing', 'ready', 'delivered'] as const) db = must<any>(updateOrderStatus(db, 'ord-seed-2', s, 'prd-pirules', now));
  assert.equal(rateOrder(db, 'ord-seed-2', 'usr-ana', 0, '', now).ok, false, 'fuera de rango');
  assert.equal(rateOrder(db, 'ord-seed-2', 'usr-luis', 4, '', now).ok, false, 'ajeno');
  db = must<any>(rateOrder(db, 'ord-seed-2', 'usr-ana', 3, ' Bien ', now));
  assert.equal(db.orders.find((o: any) => o.id === 'ord-seed-2')!.rating!.comment, 'Bien');
  assert.deepEqual(producerRating(db, 'prd-pirules'), { average: 4, count: 3 });
  assert.equal(producerRating(seed(), 'prd-bajio'), null);
});

console.log('Productor');
const input = (o: Partial<ProductInput> = {}): ProductInput => ({
  name: 'Miel de abeja', description: 'Miel pura', category: 'otros', price: 120, unit: 'litro',
  presentation: 'Frasco 1 L', stock: 10, status: 'published', ...o,
});
test('crear producto lo publica en el catálogo del consumidor', () => {
  const db = seed();
  const { db: d2, product } = must<{ db: any; product: any }>(saveProduct(db, 'prd-pirules', input(), now));
  assert.equal(product.producerId, 'prd-pirules');
  assert.ok(searchProducts(d2, { query: 'miel' }).some((p) => p.id === product.id));
});
test('editar precio y existencias se refleja; pausar lo oculta; publicar lo muestra', () => {
  let db = seed();
  db = must<{ db: any }>(saveProduct(db, 'prd-pirules', { ...input({ id: 'pro-01', name: 'Leche entera de rancho', price: 24, stock: 33, category: 'lacteos' }) }, now)).db;
  const p = db.products.find((x: any) => x.id === 'pro-01')!;
  assert.equal(p.price, 24); assert.equal(p.stock, 33);
  db = must<any>(setProductStatus(db, 'prd-pirules', 'pro-01', 'paused', now));
  assert.ok(!searchProducts(db, { query: 'leche entera de rancho' }).length);
  db = must<any>(setProductStatus(db, 'prd-pirules', 'pro-01', 'published', now));
  assert.ok(searchProducts(db, { query: 'leche entera de rancho' }).length === 1);
});
test('validaciones y permisos de producto', () => {
  const db = seed();
  assert.equal(saveProduct(db, 'prd-pirules', input({ name: 'ab' }), now).ok, false);
  assert.equal(saveProduct(db, 'prd-pirules', input({ price: 0 }), now).ok, false);
  assert.equal(saveProduct(db, 'prd-pirules', input({ price: null }), now).ok, false);
  assert.equal(saveProduct(db, 'prd-pirules', input({ stock: -1 }), now).ok, false);
  assert.equal(saveProduct(db, 'prd-esperanza', input({ id: 'pro-01' }), now).ok, false, 'ajeno');
  assert.equal(setProductStatus(db, 'prd-esperanza', 'pro-01', 'paused', now).ok, false);
  assert.equal(setProductStock(db, 'prd-pirules', 'pro-01', -3, now).ok, false);
});
test('resumen de ventas del productor demo', () => {
  const s = producerStats(seed(), 'prd-pirules');
  assert.equal(s.deliveredCount, 12);
  assert.equal(s.deliveredRevenue, 3877.5);
  assert.equal(s.pendingCount, 1);
  assert.equal(s.inProgressCount, 1);
  assert.equal(s.publishedCount, 6);
  assert.equal(s.outOfStockCount, 1);
  assert.ok(s.topProducts.length > 0 && s.topProducts[0].revenue >= s.topProducts[s.topProducts.length - 1].revenue);
});
test('producto: nombre repetido, unidades enteras, decimales y longitudes', () => {
  const db = seed();
  const mine = db.products.filter((p) => p.producerId === 'prd-pirules');
  assert.ok(validateProduct(input({ name: 'queso FRESCO', unit: 'kg', category: 'lacteos' }), mine).name, 'nombre repetido (sin acentos/mayúsculas)');
  assert.equal(validateProduct(input({ id: 'pro-02', name: 'Queso fresco', unit: 'kg', category: 'lacteos' }), mine).name, undefined, 'editar el mismo producto no cuenta como repetido');
  assert.equal(validateProduct(input({ name: 'Queso fresco', unit: 'pieza' }), mine).name, undefined, 'misma palabra con otra unidad se permite');
  assert.ok(validateProduct(input({ unit: 'pieza', stock: 2.5 })).stock, 'piezas deben ser enteras');
  assert.equal(validateProduct(input({ unit: 'kg', stock: 2.5 })).stock, undefined);
  assert.ok(validateProduct(input({ price: 10.999 })).price, 'máximo 2 decimales');
  assert.ok(validateProduct(input({ name: '123' })).name, 'el nombre necesita letras');
  assert.ok(validateProduct(input({ name: 'x'.repeat(61) })).name);
  assert.ok(validateProduct(input({ description: 'x'.repeat(301) })).description);
  assert.ok(validateProduct(input({ price: null, stock: null })).price && validateProduct(input({ stock: null })).stock);
  assert.equal(saveProduct(db, 'prd-pirules', input({ name: 'Queso fresco', unit: 'kg', category: 'lacteos' }), now).ok, false, 'saveProduct también rechaza repetidos');
});
test('parseNumber acepta coma decimal y rechaza texto', () => {
  assert.equal(parseNumber('12,5'), 12.5);
  assert.equal(parseNumber(' 7 '), 7);
  assert.equal(parseNumber('abc'), null);
  assert.equal(parseNumber(''), null);
  assert.equal(parseNumber('-3'), null);
});

console.log('Ventas del productor');
const salesNow = new Date('2026-11-27T20:00:00Z'); // viernes 27 nov, 14:00 hora de México
const salesDb = () => createSeedDb(salesNow);
test('historial: filtros por estado, del más reciente al más antiguo', () => {
  const db = salesDb();
  assert.deepEqual(historyCounts(db, 'prd-pirules'), { delivered: 12, active: 1, closed: 0 });
  const d = historyOrders(db, 'prd-pirules', 'delivered');
  assert.equal(d.length, 12);
  assert.equal(d[0].number, 'CJ-0006'); // entregado hoy
  assert.ok(d.every((o) => o.status === 'delivered' && o.producerId === 'prd-pirules'));
  assert.deepEqual(historyOrders(db, 'prd-pirules', 'active').map((o) => o.number), ['CJ-0004']);
  assert.deepEqual(historyCounts(db, 'prd-bajio'), { delivered: 0, active: 0, closed: 0 });
});
test('resumen hoy / semana / mes contra el periodo anterior', () => {
  const db = salesDb();
  const day = periodSummary(db, 'prd-pirules', 'day', salesNow);
  assert.deepEqual([day.revenue, day.orders, day.previousRevenue, day.changePct], [260, 1, 158, 65]);
  const week = periodSummary(db, 'prd-pirules', 'week', salesNow);
  assert.deepEqual([week.revenue, week.orders, week.previousRevenue, week.changePct], [1133, 5, 1030, 10]);
  const month = periodSummary(db, 'prd-pirules', 'month', salesNow);
  assert.deepEqual([month.revenue, month.orders, month.previousRevenue], [3125, 10, 752.5]);
});
test('sin ventas previas no hay porcentaje (evita dividir entre cero)', () => {
  const s = periodSummary(salesDb(), 'prd-bajio', 'week', salesNow);
  assert.deepEqual([s.revenue, s.orders, s.changePct], [0, 0, null]);
});
test('estadísticas por día: 7 barras, el último es hoy, y productos más vendidos', () => {
  const st = salesStats(salesDb(), 'prd-pirules', 'day', salesNow);
  assert.equal(st.buckets.length, 7);
  assert.ok(st.buckets[6].isCurrent && st.buckets[6].label === 'Hoy' && st.buckets[6].revenue === 260);
  assert.equal(st.windowRevenue, 1133);
  assert.equal(st.windowOrders, 5);
  assert.equal(st.averageTicket, 226.6);
  assert.equal(st.buckets.reduce((s, b) => s + b.revenue, 0), st.windowRevenue, 'la gráfica suma el total');
  assert.deepEqual(st.topProducts.slice(0, 2).map((p) => [p.productId, p.revenue]), [['pro-04', 315], ['pro-05', 225]]);
});
test('estadísticas por semana y mes: 6 periodos que suman lo vendido', () => {
  const db = salesDb();
  const w = salesStats(db, 'prd-pirules', 'week', salesNow);
  const m = salesStats(db, 'prd-pirules', 'month', salesNow);
  assert.equal(w.buckets.length, 6);
  assert.equal(m.buckets.length, 6);
  assert.equal(m.windowRevenue, 3877.5);
  assert.deepEqual(m.buckets.slice(-2).map((b) => b.revenue), [752.5, 3125]);
  assert.equal(w.buckets.reduce((s, b) => s + b.revenue, 0), w.windowRevenue);
});
test('una venta nueva (pedido entregado hoy) aparece en historial y estadísticas', () => {
  let db = salesDb();
  for (const s of ['accepted', 'preparing', 'ready', 'delivered'] as const) db = must<any>(updateOrderStatus(db, 'ord-seed-2', s, 'prd-pirules', salesNow));
  assert.equal(historyCounts(db, 'prd-pirules').delivered, 13);
  const day = periodSummary(db, 'prd-pirules', 'day', salesNow);
  assert.equal(day.orders, 2);
  assert.equal(day.revenue, 260 + 75 + 277.5);
});

console.log(`\n${passed} pruebas correctas${process.exitCode ? ' — HAY FALLOS' : ''}`);
