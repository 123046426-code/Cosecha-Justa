import type { CategoryId, Db, Order, OrderItem, OrderStatus, Producer, Product, UnitId, User } from '../types';
import { round2 } from '../utils/format';

/** Cuentas de demostración (el README las documenta). */
export const DEMO_CONSUMER = { email: 'consumidor@demo.com', password: 'demo1234' };
export const DEMO_PRODUCER = { email: 'productor@demo.com', password: 'demo1234' };

export const DB_VERSION = 1 as const;

const ago = (now: Date, days: number, hours = 0): string =>
  new Date(now.getTime() - days * 86400000 - hours * 3600000).toISOString();

/** Datos ficticios con fines de demostración. Productores y lugares no corresponden a personas reales. */
export function createSeedDb(now: Date): Db {
  const created = ago(now, 30);

  const users: User[] = [
    { id: 'usr-ana', name: 'Ana Torres', email: DEMO_CONSUMER.email, password: DEMO_CONSUMER.password, role: 'consumer', phone: '442 555 0101', address: 'Calle Hidalgo 24, Centro, Pedro Escobedo, Qro.', createdAt: created },
    { id: 'usr-luis', name: 'Luis Mendoza', email: 'luis@demo.com', password: 'demo1234', role: 'consumer', phone: '442 555 0102', address: 'Av. Zaragoza 310, San Juan del Río, Qro.', createdAt: created },
    { id: 'usr-ernesto', name: 'Ernesto Vega', email: DEMO_PRODUCER.email, password: DEMO_PRODUCER.password, role: 'producer', producerId: 'prd-pirules', phone: '442 555 0201', createdAt: created },
    { id: 'usr-rosa', name: 'Rosa Hernández', email: 'rosa@demo.com', password: 'demo1234', role: 'producer', producerId: 'prd-esperanza', createdAt: created },
    { id: 'usr-ramirez', name: 'Familia Ramírez', email: 'ramirez@demo.com', password: 'demo1234', role: 'producer', producerId: 'prd-lucia', createdAt: created },
    { id: 'usr-marta', name: 'Marta Olvera', email: 'marta@demo.com', password: 'demo1234', role: 'producer', producerId: 'prd-naranjal', createdAt: created },
    { id: 'usr-coop', name: 'Cooperativa del Bajío', email: 'coop@demo.com', password: 'demo1234', role: 'producer', producerId: 'prd-bajio', createdAt: created },
    { id: 'usr-miguel', name: 'Miguel Ángel Ruiz', email: 'miguel@demo.com', password: 'demo1234', role: 'producer', producerId: 'prd-sanmiguel', createdAt: created },
  ];

  const producers: Producer[] = [
    { id: 'prd-pirules', userId: 'usr-ernesto', farmName: 'Rancho Los Pirules', ownerName: 'Ernesto Vega', location: 'Pedro Escobedo, Qro.', description: 'Rancho familiar de tercera generación. Producimos leche, quesos, carne de res y huevo de rancho, con ganado alimentado en pastoreo.', phone: '442 555 0201', deliveryOptions: ['pickup', 'delivery'], emoji: '🐄' },
    { id: 'prd-esperanza', userId: 'usr-rosa', farmName: 'Lácteos La Esperanza', ownerName: 'Rosa Hernández', location: 'San Juan del Río, Qro.', description: 'Elaboramos quesos, crema y yogurt con leche de nuestras propias vacas, sin conservadores.', phone: '442 555 0202', deliveryOptions: ['pickup', 'delivery'], emoji: '🧀' },
    { id: 'prd-lucia', userId: 'usr-ramirez', farmName: 'Granja Santa Lucía', ownerName: 'Familia Ramírez', location: 'Amealco de Bonfil, Qro.', description: 'Gallinas criadas en libertad. Huevo fresco todos los días y pollo de campo bajo pedido.', phone: '442 555 0203', deliveryOptions: ['pickup'], emoji: '🐔' },
    { id: 'prd-naranjal', userId: 'usr-marta', farmName: 'Huerta El Naranjal', ownerName: 'Marta Olvera', location: 'Tequisquiapan, Qro.', description: 'Frutas y verduras de temporada, cosechadas el mismo día de la entrega.', phone: '442 555 0204', deliveryOptions: ['pickup', 'delivery'], emoji: '🍊' },
    { id: 'prd-bajio', userId: 'usr-coop', farmName: 'Cooperativa del Bajío', ownerName: 'Cooperativa del Bajío', location: 'Colón, Qro.', description: 'Pequeños productores de cereales y leguminosas que venden juntos a precio justo.', phone: '442 555 0205', deliveryOptions: ['pickup', 'delivery'], emoji: '🌽' },
    { id: 'prd-sanmiguel', userId: 'usr-miguel', farmName: 'Rancho San Miguel', ownerName: 'Miguel Ángel Ruiz', location: 'El Marqués, Qro.', description: 'Carne de cerdo y borrego de crianza local, cortes frescos por encargo.', phone: '442 555 0206', deliveryOptions: ['pickup'], emoji: '🐑' },
  ];

  let n = 0;
  const prod = (
    producerId: string, name: string, category: CategoryId, price: number, unit: UnitId,
    presentation: string, stock: number, description: string, status: 'published' | 'paused' = 'published',
  ): Product => {
    n += 1;
    return { id: `pro-${String(n).padStart(2, '0')}`, producerId, name, description, category, price, unit, presentation, stock, status, createdAt: ago(now, 20, n), updatedAt: ago(now, 2) };
  };

  const products: Product[] = [
    prod('prd-pirules', 'Leche entera de rancho', 'lacteos', 22, 'litro', 'Botella de 1 litro', 40, 'Leche bronca de ordeña de la mañana. Se recomienda hervirla antes de consumir.'),
    prod('prd-pirules', 'Queso fresco', 'lacteos', 140, 'kg', 'Pieza de aprox. 500 g', 12, 'Queso fresco artesanal, suave y ligeramente salado.'),
    prod('prd-pirules', 'Carne de res molida', 'carne', 185, 'kg', 'Bolsa al vacío de 1 kg', 18, 'Carne molida de res de pastoreo, sin conservadores.'),
    prod('prd-pirules', 'Bistec de res', 'carne', 210, 'kg', 'Charola de aprox. 500 g', 3, 'Corte de bistec fresco, cortado al día.'),
    prod('prd-pirules', 'Huevo de rancho', 'huevos', 75, 'docena', 'Charola de 12 piezas', 25, 'Huevo de gallinas criadas en libertad.'),
    prod('prd-pirules', 'Panela', 'lacteos', 130, 'kg', 'Pieza de aprox. 400 g', 0, 'Queso panela fresco. Temporalmente agotado.'),
    prod('prd-esperanza', 'Leche entera pasteurizada', 'lacteos', 26, 'litro', 'Botella de 1 litro', 60, 'Leche pasteurizada de nuestras vacas.'),
    prod('prd-esperanza', 'Queso Oaxaca', 'lacteos', 190, 'kg', 'Bola de aprox. 400 g', 15, 'Queso de hebra, ideal para quesadillas.'),
    prod('prd-esperanza', 'Queso fresco', 'lacteos', 150, 'kg', 'Pieza de aprox. 500 g', 20, 'Queso fresco elaborado a diario.'),
    prod('prd-esperanza', 'Yogurt natural', 'lacteos', 48, 'litro', 'Envase de 1 litro', 30, 'Yogurt natural sin azúcar añadida.'),
    prod('prd-esperanza', 'Crema de rancho', 'lacteos', 85, 'litro', 'Frasco de 500 ml (precio por litro)', 14, 'Crema espesa y fresca.'),
    prod('prd-lucia', 'Huevo blanco', 'huevos', 58, 'docena', 'Charola de 12 piezas', 80, 'Huevo fresco recolectado del día.'),
    prod('prd-lucia', 'Huevo de rancho', 'huevos', 80, 'docena', 'Charola de 12 piezas', 30, 'Huevo de campo, yema intensa.'),
    prod('prd-lucia', 'Pollo de campo', 'carne', 125, 'kg', 'Pollo entero de 2 a 2.5 kg', 10, 'Pollo criado en libertad, bajo pedido.'),
    prod('prd-naranjal', 'Naranja', 'frutas', 18, 'kg', 'Bolsa de 2 kg', 100, 'Naranja de jugo, dulce.'),
    prod('prd-naranjal', 'Limón', 'frutas', 25, 'kg', 'Bolsa de 1 kg', 60, 'Limón con semilla, muy jugoso.'),
    prod('prd-naranjal', 'Jitomate', 'verduras', 22, 'kg', 'Por kilo', 45, 'Jitomate saladette de temporada.'),
    prod('prd-naranjal', 'Zanahoria', 'verduras', 16, 'kg', 'Por kilo', 35, 'Zanahoria fresca sin tierra.'),
    prod('prd-naranjal', 'Cilantro', 'verduras', 10, 'manojo', 'Manojo grande', 40, 'Cilantro recién cortado.'),
    prod('prd-naranjal', 'Calabacita', 'verduras', 20, 'kg', 'Por kilo', 25, 'Calabacita tierna.', 'paused'),
    prod('prd-bajio', 'Maíz blanco', 'cereales', 14, 'kg', 'Costal de 5 kg', 200, 'Maíz blanco criollo para tortilla o pozole.'),
    prod('prd-bajio', 'Frijol negro', 'cereales', 38, 'kg', 'Bolsa de 1 kg', 90, 'Frijol negro de la cosecha reciente.'),
    prod('prd-bajio', 'Avena en hojuelas', 'cereales', 30, 'kg', 'Bolsa de 1 kg', 50, 'Avena natural sin azúcar.'),
    prod('prd-sanmiguel', 'Carne de cerdo (maciza)', 'carne', 140, 'kg', 'Por kilo', 22, 'Maciza de cerdo fresca, cortes por encargo.'),
    prod('prd-sanmiguel', 'Carne de borrego', 'carne', 230, 'kg', 'Por kilo', 9, 'Borrego de crianza local.'),
  ];

  const item = (productId: string, quantity: number): OrderItem => {
    const p = products.find((x) => x.id === productId) as Product;
    return { productId, name: p.name, category: p.category, unit: p.unit, price: p.price, quantity };
  };
  const hist = (...steps: [OrderStatus, number, number][]) =>
    steps.map(([status, d, h]) => ({ status, at: ago(now, d, h) }));

  const mkOrder = (
    number: number, consumer: User, producer: Producer, items: OrderItem[], status: OrderStatus,
    method: 'pickup' | 'delivery', notes: string, history: Order['history'],
  ): Order => ({
    id: `ord-seed-${number}`,
    number: `CJ-${String(number).padStart(4, '0')}`,
    consumerId: consumer.id, consumerName: consumer.name,
    producerId: producer.id, producerName: producer.farmName,
    items, total: round2(items.reduce((s, i) => s + i.price * i.quantity, 0)),
    status, deliveryMethod: method,
    deliveryAddress: method === 'delivery' ? consumer.address ?? '' : '',
    notes, createdAt: history[0].at, updatedAt: history[history.length - 1].at, history,
  });

  const [ana, luis] = [users[0], users[1]];
  const [pirules, esperanza] = [producers[0], producers[1]];
  const orders: Order[] = [
    mkOrder(1, ana, pirules, [item('pro-02', 1), item('pro-01', 2)], 'delivered', 'pickup', '',
      hist(['pending', 3, 5], ['accepted', 3, 4], ['preparing', 3, 2], ['ready', 2, 20], ['delivered', 2, 18])),
    mkOrder(2, ana, pirules, [item('pro-05', 1), item('pro-03', 1.5)], 'pending', 'delivery', 'Por favor llamar al llegar.',
      hist(['pending', 0, 1])),
    mkOrder(3, ana, esperanza, [item('pro-08', 0.5), item('pro-10', 2)], 'ready', 'pickup', '',
      hist(['pending', 1, 8], ['accepted', 1, 7], ['preparing', 1, 5], ['ready', 0, 3])),
    mkOrder(4, luis, pirules, [item('pro-04', 1), item('pro-01', 3)], 'accepted', 'delivery', '',
      hist(['pending', 0, 5], ['accepted', 0, 3])),
    mkOrder(5, luis, pirules, [item('pro-03', 2), item('pro-05', 2)], 'delivered', 'pickup', '',
      hist(['pending', 8, 2], ['accepted', 8, 1], ['preparing', 7, 20], ['ready', 7, 18], ['delivered', 7, 16])),
  ];

  // Historial de entregas anteriores (para que ventas y estadísticas tengan datos de ejemplo).
  const delivered = (
    number: number, consumer: User, items: OrderItem[], days: number, hours: number, method: 'pickup' | 'delivery',
  ) =>
    mkOrder(number, consumer, pirules, items, 'delivered', method, '',
      hist(['pending', days, hours + 5], ['accepted', days, hours + 4], ['preparing', days, hours + 3], ['ready', days, hours + 1], ['delivered', days, hours]));
  orders.push(
    delivered(6, luis, [item('pro-03', 1), item('pro-05', 1)], 0, 3, 'pickup'),
    delivered(7, ana, [item('pro-01', 4), item('pro-02', 0.5)], 1, 5, 'delivery'),
    delivered(8, luis, [item('pro-04', 1.5)], 2, 4, 'pickup'),
    delivered(9, ana, [item('pro-05', 2), item('pro-01', 3)], 4, 2, 'pickup'),
    delivered(10, luis, [item('pro-03', 2), item('pro-02', 1)], 9, 3, 'delivery'),
    delivered(11, ana, [item('pro-02', 1.5), item('pro-05', 1)], 12, 6, 'pickup'),
    delivered(12, luis, [item('pro-01', 6), item('pro-05', 2)], 16, 4, 'pickup'),
    delivered(13, ana, [item('pro-03', 1), item('pro-04', 1)], 22, 2, 'delivery'),
    delivered(14, luis, [item('pro-05', 3), item('pro-02', 1)], 27, 5, 'pickup'),
    delivered(15, ana, [item('pro-01', 5), item('pro-03', 1.5)], 31, 3, 'delivery'),
  );

  orders[0].rating = { stars: 5, comment: 'Excelente queso, muy fresco.', at: ago(now, 2, 10) };
  orders[4].rating = { stars: 4, comment: 'Buena carne y buen trato.', at: ago(now, 7, 8) };

  return {
    version: DB_VERSION,
    users, producers, products, orders,
    carts: {},
    sessionUserId: null,
    orderCounter: orders.length,
  };
}
