import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import { DB_VERSION } from '../data/seed';
import type * as auth from '../domain/auth';
import * as cart from '../domain/cart';
import type * as products from '../domain/products';
import { fail, ok, type Result } from '../domain/result';
import { api, ApiError, setApiToken, setUnauthorizedHandler, toCartLines, toOrder, toProducer, toProduct, toUser, type ApiUser } from '../services/api';
import { clearDb, loadDb, saveDb } from '../services/localStore';
import { RefreshContext } from '../services/refreshContext';
import { clearToken, loadSession, saveSession } from '../services/session';
import type { Db, DeliveryMethod, Order, OrderStatus, Producer, Product, ProductStatus, User } from '../types';
import { genId, round2 } from '../utils/format';

/**
 * ESTADO GLOBAL conectado a la API (FastAPI + PostgreSQL).
 *
 * Las pantallas siguen leyendo `db` con la misma forma que antes (usuarios, productores, productos,
 * pedidos, carrito). La diferencia es que ahora `db` se llena con datos REALES de la API y cada acción
 * llama al servidor; la respuesta del servidor es la que se muestra.
 * Una copia de lo último que llegó se guarda en el teléfono solo para poder mostrar algo si no hay
 * conexión al abrir la app (no se usa para crear pedidos ni guardar cambios sin servidor).
 */
interface AppContextValue {
  db: Db;
  user: User | null;
  producer: Producer | null;
  cartLines: cart.CartLineDetail[];
  cartCount: number;
  cartTotal: number;
  /** true mientras se recargan los datos del servidor. */
  refreshing: boolean;
  /** false si la última comunicación con la API falló por falta de conexión. */
  online: boolean;
  refresh: () => Promise<Result<true>>;

  login: (email: string, password: string) => Promise<Result<true>>;
  register: (input: auth.RegisterInput) => Promise<Result<true>>;
  logout: () => Promise<void>;
  updateProfile: (patch: Parameters<typeof auth.updateUserProfile>[2]) => Promise<Result<true>>;
  updateProducer: (patch: Parameters<typeof auth.updateProducerProfile>[2]) => Promise<Result<true>>;

  setCartQuantity: (productId: string, quantity: number) => Promise<Result<true>>;
  fixCart: () => Promise<void>;
  placeOrder: (input: { method: DeliveryMethod; address: string; notes: string }) => Promise<Result<Order[]>>;
  cancelOrder: (orderId: string) => Promise<Result<true>>;
  rateOrder: (orderId: string, stars: number, comment: string) => Promise<Result<true>>;

  saveProduct: (input: products.ProductInput) => Promise<Result<Product>>;
  setProductStatus: (productId: string, status: ProductStatus) => Promise<Result<true>>;
  setProductStock: (productId: string, stock: number) => Promise<Result<true>>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<Result<true>>;

  /** Antes "Restablecer datos de demostración": ahora vuelve a descargar todo del servidor. */
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const emptyDb = (): Db => ({ version: DB_VERSION, users: [], producers: [], products: [], orders: [], carts: {}, sessionUserId: null, orderCounter: 0 });

const errorText = (e: unknown): string =>
  e instanceof ApiError ? e.message : 'Ocurrió un error inesperado. Inténtalo de nuevo.';

/** Une listas por id: los elementos de `extra` reemplazan a los de `base`. */
function mergeById<T extends { id: string }>(base: T[], extra: T[]): T[] {
  const map = new Map(base.map((x) => [x.id, x]));
  for (const x of extra) map.set(x.id, x);
  return [...map.values()];
}

/** Descarga del servidor todo lo que necesita el perfil que inició sesión. */
async function fetchAll(me: ApiUser): Promise<Db> {
  const user = toUser(me);
  const [catalog, producers] = await Promise.all([api.products(), api.producers()]);
  let productsList = catalog.items.map(toProduct);
  let producersList = producers.map(toProducer);
  let orders: Order[] = [];
  const carts: Db['carts'] = {};
  // Contactos de los consumidores que aparecen en los pedidos del productor (nombre y teléfono).
  const contacts: User[] = [];

  if (user.role === 'producer') {
    const [mine, received] = await Promise.all([api.myProducts(), api.receivedOrders()]);
    productsList = mergeById(productsList, mine.map(toProduct)); // incluye los pausados
    orders = received.map(toOrder);
    for (const o of received) {
      const id = String(o.consumer_id);
      if (!contacts.some((u) => u.id === id))
        contacts.push({ id, name: o.consumer_name, email: '', role: 'consumer', phone: o.consumer_phone || undefined, createdAt: o.created_at });
    }
    if (me.producer_profile) producersList = mergeById(producersList, [{ ...toProducer(me.producer_profile), rating: producersList.find((p) => p.id === String(me.producer_profile?.id))?.rating }]);
  } else if (user.role === 'consumer') {
    const [c, mine] = await Promise.all([api.cart(), api.myOrders()]);
    carts[user.id] = toCartLines(c);
    // Productos del carrito que ya no se publican (pausados): se conservan para avisar al consumidor.
    productsList = mergeById(productsList, c.items.filter((i) => !productsList.some((p) => p.id === String(i.product_id))).map((i) => toProduct(i.product)));
    orders = mine.map(toOrder);
  }

  return {
    version: DB_VERSION,
    users: [user, ...contacts.filter((c) => c.id !== user.id)],
    producers: producersList,
    products: productsList,
    orders,
    carts,
    sessionUserId: user.id,
    orderCounter: orders.length,
  };
}

/** La sesión se renueva al abrir la app cuando le quedan menos de 15 días de vigencia (el token dura 30). */
const RENEW_WHEN_LEFT_MS = 15 * 24 * 60 * 60 * 1000;

export function AppProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Db | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [online, setOnline] = useState(true);
  const ref = useRef<Db | null>(null);
  const checkoutKey = useRef<string | null>(null);
  /** Momento (ms) en que vence el token guardado; sirve para renovarlo antes de que caduque. */
  const sessionExpiry = useRef<number | null>(null);

  const commit = useCallback((next: Db) => {
    ref.current = next;
    setDb(next);
    void saveDb(next);
  }, []);

  const signOutLocal = useCallback(async () => {
    setApiToken(null);
    sessionExpiry.current = null;
    await clearToken();
    await clearDb();
    checkoutKey.current = null;
    ref.current = emptyDb();
    setDb(emptyDb());
  }, []);

  /** Descarga todo de nuevo. Si no hay conexión, conserva lo que ya se mostraba. */
  const reload = useCallback(async (): Promise<Result<true>> => {
    setRefreshing(true);
    try {
      const me = await api.me();
      if (me.role === 'administrador') {
        await signOutLocal();
        return fail('Las cuentas de administrador se usan en el panel web.');
      }
      const next = await fetchAll(me);
      commit(next);
      setOnline(true);
      return ok(true);
    } catch (e) {
      if (e instanceof ApiError && e.isNetwork) setOnline(false);
      // 403 = el administrador desactivó la cuenta: se cierra la sesión guardada.
      if (e instanceof ApiError && e.status === 403) await signOutLocal();
      return fail(errorText(e));
    } finally {
      setRefreshing(false);
    }
  }, [commit, signOutLocal]);

  /** Pide un token nuevo cuando al guardado le quedan menos de 15 días. Sin conexión no pasa nada: se reintenta después. */
  const renewSession = useCallback(async () => {
    const exp = sessionExpiry.current;
    if (exp === null || exp - Date.now() > RENEW_WHEN_LEFT_MS) return;
    try {
      const t = await api.refresh();
      setApiToken(t.access_token);
      sessionExpiry.current = Date.parse(t.expires_at);
      await saveSession(t.access_token, t.expires_at);
    } catch {
      /* se intentará de nuevo la próxima vez que se abra la app */
    }
  }, []);

  // Arranque: recupera la sesión guardada y descarga los datos.
  useEffect(() => {
    let alive = true;
    setUnauthorizedHandler(() => {
      void signOutLocal();
    });
    (async () => {
      const saved = await loadSession();
      if (!saved) {
        if (alive) {
          ref.current = emptyDb();
          setDb(emptyDb());
        }
        return;
      }
      setApiToken(saved.token);
      // Si la sesión se guardó con una versión anterior (sin fecha), se renueva de inmediato.
      sessionExpiry.current = saved.expiresAt ? Date.parse(saved.expiresAt) : Date.now();
      const r = await reload();
      if (!alive) return;
      if (r.ok) await renewSession();
      if (!r.ok && !ref.current) {
        // Sin conexión al abrir: muestra la última copia descargada (si existe) para no dejar la app vacía.
        const cached = await loadDb();
        ref.current = cached ?? emptyDb();
        setDb(ref.current);
      }
    })();
    return () => {
      alive = false;
      setUnauthorizedHandler(null);
    };
  }, [reload, renewSession, signOutLocal]);

  // Actualiza al volver a la app y cada 30 s mientras está abierta (pedidos nuevos, cambios de estado…).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active' && ref.current?.sessionUserId) void reload().then(renewSession);
    });
    const timer = setInterval(() => {
      if (AppState.currentState === 'active' && ref.current?.sessionUserId) void reload();
    }, 30000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [reload, renewSession]);

  const value = useMemo<AppContextValue | null>(() => {
    if (!db) return null;
    const cur = () => ref.current as Db;
    const user = db.users.find((u) => u.id === db.sessionUserId) ?? null;
    const producer = (user?.producerId && db.producers.find((p) => p.id === user.producerId)) || null;
    const cartLines = user ? cart.cartDetails(db, user.id) : [];

    /** Ejecuta una llamada a la API y después recarga los datos. */
    const run = async (fn: () => Promise<unknown>): Promise<Result<true>> => {
      try {
        await fn();
        setOnline(true);
      } catch (e) {
        if (e instanceof ApiError && e.isNetwork) setOnline(false);
        return fail(errorText(e));
      }
      await reload();
      return ok(true);
    };

    const startSession = async (t: { access_token: string; expires_at: string; user: ApiUser }): Promise<Result<true>> => {
      if (t.user.role === 'administrador') return fail('Las cuentas de administrador se usan en el panel web, no en la app móvil.');
      setApiToken(t.access_token);
      sessionExpiry.current = Date.parse(t.expires_at);
      await saveSession(t.access_token, t.expires_at);
      const r = await reload();
      if (!r.ok) {
        await signOutLocal();
        return r;
      }
      return ok(true);
    };

    const patchLocalProduct = (productId: string, patch: Partial<Product>) => {
      const d = cur();
      commit({ ...d, products: d.products.map((p) => (p.id === productId ? { ...p, ...patch } : p)) });
    };

    const setLocalCart = (lines: Db['carts'][string]) => {
      const d = cur();
      if (user) commit({ ...d, carts: { ...d.carts, [user.id]: lines } });
    };

    return {
      db, user, producer, cartLines,
      cartCount: cartLines.length,
      cartTotal: cart.cartTotal(cartLines),
      refreshing, online,
      refresh: reload,

      login: async (email, password) => {
        try {
          return await startSession(await api.login(email.trim().toLowerCase(), password));
        } catch (e) {
          if (e instanceof ApiError && e.isNetwork) setOnline(false);
          return fail(errorText(e));
        }
      },
      register: async (input) => {
        try {
          const t = await api.register({
            full_name: input.name.trim(), email: input.email.trim().toLowerCase(), password: input.password,
            role: input.role === 'producer' ? 'productor' : 'consumidor',
            ...(input.role === 'producer' ? { farm_name: (input.farmName ?? '').trim(), location: (input.location ?? '').trim() } : {}),
          });
          return await startSession(t);
        } catch (e) {
          return fail(errorText(e));
        }
      },
      logout: async () => {
        try {
          await api.logout();
        } catch {
          /* aunque falle la red, se cierra la sesión en el teléfono */
        }
        await signOutLocal();
      },
      updateProfile: (patch) =>
        user ? run(() => api.updateMe({ full_name: patch.name?.trim(), phone: patch.phone, default_address: patch.address })) : Promise.resolve(fail('Sin sesión.')),
      updateProducer: (patch) =>
        producer
          ? run(() => api.updateProducerProfile({
              farm_name: patch.farmName, owner_name: patch.ownerName, location: patch.location, description: patch.description,
              phone: patch.phone, delivery_options: patch.deliveryOptions,
            }))
          : Promise.resolve(fail('No tienes perfil de productor.')),

      setCartQuantity: async (productId, quantity) => {
        if (!user) return fail('Inicia sesión para usar el carrito.');
        const product = cur().products.find((p) => p.id === productId);
        const q = product ? Math.max(0, Math.min(round2(quantity), product.stock)) : 0;
        // Se muestra el cambio de inmediato y se confirma con el servidor.
        const before = cur().carts[user.id] ?? [];
        setLocalCart(cart.setCartQuantity(cur(), user.id, productId, q).carts[user.id] ?? []);
        try {
          const c = await api.setCartQuantity(productId, q);
          setLocalCart(toCartLines(c));
          setOnline(true);
          return ok(true);
        } catch (e) {
          setLocalCart(before);
          if (e instanceof ApiError && e.isNetwork) setOnline(false);
          return fail(errorText(e));
        }
      },
      fixCart: async () => {
        if (!user) return;
        try {
          for (const d of cart.cartDetails(cur(), user.id)) {
            if (d.problem === 'unavailable') await api.setCartQuantity(d.product.id, 0);
            else if (d.problem === 'stock') await api.setCartQuantity(d.product.id, d.product.stock);
          }
        } catch {
          /* se recarga igualmente para mostrar el estado real */
        }
        await reload();
      },
      placeOrder: async (input) => {
        if (!user) return fail('Inicia sesión para hacer un pedido.');
        // La misma clave se reutiliza si se reintenta: la API no crea pedidos duplicados.
        checkoutKey.current ??= genId('chk');
        try {
          const created = await api.checkout({
            delivery_method: input.method, delivery_address: input.method === 'delivery' ? input.address.trim() : '',
            notes: input.notes.trim(), checkout_key: checkoutKey.current,
          });
          checkoutKey.current = null;
          await reload();
          return ok(created.map(toOrder));
        } catch (e) {
          if (e instanceof ApiError && !e.isNetwork) checkoutKey.current = null; // error de negocio: el siguiente intento es nuevo
          if (e instanceof ApiError && e.isNetwork) setOnline(false);
          await reload();
          return fail(errorText(e));
        }
      },
      cancelOrder: (orderId) => run(() => api.cancelOrder(orderId)),
      rateOrder: (orderId, stars, comment) => run(() => api.rateOrder(orderId, stars, comment.trim())),

      saveProduct: async (input) => {
        if (!producer) return fail('No tienes perfil de productor.');
        const body = {
          name: input.name.trim(), description: input.description.trim(), category: input.category, unit: input.unit,
          presentation: input.presentation.trim(), price: round2(input.price ?? 0), stock: round2(input.stock ?? 0), status: input.status,
        };
        try {
          const saved = input.id ? await api.updateProduct(input.id, body) : await api.createProduct(body);
          await reload();
          return ok(toProduct(saved));
        } catch (e) {
          if (e instanceof ApiError && e.isNetwork) setOnline(false);
          return fail(errorText(e));
        }
      },
      setProductStatus: async (productId, status) => {
        patchLocalProduct(productId, { status });
        const r = await run(() => api.setProductStatus(productId, status));
        if (!r.ok) await reload(); // vuelve a mostrar el valor real del servidor
        return r;
      },
      setProductStock: async (productId, stock) => {
        // Se muestra al instante (los botones − / + responden rápido) y se confirma con el servidor.
        patchLocalProduct(productId, { stock: round2(stock) });
        try {
          await api.setProductStock(productId, round2(stock));
          setOnline(true);
          return ok(true);
        } catch (e) {
          if (e instanceof ApiError && e.isNetwork) setOnline(false);
          await reload();
          return fail(errorText(e));
        }
      },
      updateOrderStatus: (orderId, status) =>
        run(() =>
          status === 'accepted' ? api.acceptOrder(orderId) : status === 'rejected' ? api.rejectOrder(orderId) : api.setOrderStatus(orderId, status),
        ),

      resetDemoData: () => {
        void reload();
      },
    };
  }, [db, commit, reload, refreshing, online, signOutLocal]);

  // El indicador de "jalar para actualizar" solo aparece cuando la persona lo pide (no en las recargas automáticas).
  const [pulling, setPulling] = useState(false);
  const refreshValue = useMemo(
    () => ({ refreshing: pulling, onRefresh: () => { setPulling(true); void reload().finally(() => setPulling(false)); } }),
    [pulling, reload],
  );

  if (!value) return null; // El splash sigue visible mientras se cargan los datos.
  return (
    <AppContext.Provider value={value}>
      <RefreshContext.Provider value={value.user ? refreshValue : null}>{children}</RefreshContext.Provider>
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de <AppProvider>.');
  return ctx;
}
