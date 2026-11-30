# Cosecha Justa - Aplicación Móvil (React Native + Expo SDK 58)

Aplicación móvil multiplataforma desarrollada con **React Native 0.88**, **Expo SDK 58** y enrutamiento basado en archivos con **Expo Router**.

La aplicación proporciona experiencias diferenciadas para **Consumidores** y **Productores**, comunicándose exclusivamente a través de la API RESTful central mediante tokens Bearer JWT y persistencia segura.

---

## 📱 Estructura de Módulos y Pantallas

```
frontend-mobile/
├── app/                             # Rutas basadas en archivos (Expo Router)
│   ├── (auth)/                      # Flujos de Autenticación
│   │   ├── welcome.tsx              # Pantalla de bienvenida e inducción
│   │   ├── login.tsx                # Inicio de sesión (con selector o credenciales)
│   │   └── register.tsx             # Registro diferenciado (Consumidor o Productor con rancho)
│   ├── (consumer)/                  # Experiencia del Consumidor
│   │   ├── home.tsx                 # Feed principal con destacados y categorías
│   │   ├── catalog.tsx              # Catálogo completo con buscador y filtros
│   │   ├── cart.tsx                 # Carrito agrupado por productor
│   │   ├── orders.tsx               # Historial de pedidos y compras
│   │   └── profile.tsx              # Perfil de usuario y direcciones
│   ├── (producer)/                  # Experiencia del Productor Agroecológico
│   │   ├── dashboard.tsx            # Resumen de actividad y métricas operativas
│   │   ├── my-products.tsx          # Gestión de catálogo (precios, stock, estado)
│   │   ├── received-orders.tsx      # Flujo logístico de pedidos (Aceptar -> Preparar -> Enviar)
│   │   ├── sales.tsx                # Analítica comercial (día, semana, mes)
│   │   └── producer-profile.tsx     # Expediente de la huerta/finca y métodos de entrega
│   ├── checkout.tsx                 # Pasarela de checkout y confirmación
│   ├── product-form.tsx             # Alta y edición de productos agroecológicos
│   ├── order/[id].tsx               # Trazabilidad y seguimiento de pedido en vivo
│   └── productor/[id].tsx           # Perfil público de productor y catálogo
├── src/
│   ├── components/ui/               # Sistema de diseño (Botones, campos, badges, cards)
│   ├── domain/                      # Reglas de negocio (cálculo de carrito, filtros, pedidos)
│   ├── services/
│   │   ├── api.ts                   # Cliente HTTP centralizado hacia FastAPI
│   │   ├── config.ts                # Detección automática de IP host para Expo Go
│   │   └── session.ts               # Manejo de token JWT y almacenamiento seguro
│   └── store/AppStore.tsx           # Estado global reactivo con fallback offline
└── scripts/
    ├── verify-domain.ts             # Pruebas de reglas de negocio en memoria
    └── verify-api.ts                # Pruebas de integración E2E contra la API real
```

---

## 🚀 Requisitos e Instalación

### 1. Requisitos Previos
- **Node.js**: v22.13 o superior
- **Expo Go**: Versión compatible con SDK 58 instalada en el dispositivo móvil
- Dispositivo móvil y computadora conectados a la **misma red Wi-Fi**

### 2. Instalación de Dependencias
```bash
cd frontend-mobile
npm install
```

### 3. Configuración de Entorno
Copia la plantilla de entorno:
```bash
cp .env.example .env
```
En Expo Go, la aplicación detecta automáticamente la IP LAN publicada por Expo y usa el puerto `8000` para la API. El teléfono y la computadora deben estar en la misma red Wi-Fi, y el firewall debe permitir conexiones entrantes a los puertos `8081` y `8000`.

No copies un valor `localhost` a `.env`: en el teléfono, `localhost` apunta al propio dispositivo. Solo define esta variable si necesitas sobrescribir la detección automática:
```env
EXPO_PUBLIC_API_URL=http://192.168.1.XX:8000/api/v1
```

### 4. Ejecución del Proyecto
```bash
# Iniciar en modo Expo Go y publicar el servidor en la red local
npx expo start --go --host lan

# Pruebas de reglas de negocio y dominio
npm run verify

# Verificación de endpoints de integración contra FastAPI
npm run verify:api
```
Abre el enlace `exp://<IP-de-tu-computadora>:8081` desde Expo Go. El cliente móvil usa la API bajo `/api/v1/mobile`; los endpoints administrativos y actuales permanecen disponibles sin cambios.

`npm run verify:api` crea cuentas, productos y pedidos; ejecútalo solo contra una base de datos de pruebas o desechable.

## APK de Android

El perfil `preview` de [eas.json](./eas.json) genera un APK instalable. La compilación de producción requiere configurar `EXPO_PUBLIC_API_URL` con una URL HTTPS pública que incluya `/api/v1`, por ejemplo `https://api.ejemplo.com/api/v1`; las direcciones LAN y `localhost` solo sirven para desarrollo.

Define `EXPO_PUBLIC_API_URL` en el entorno `preview` de EAS y usa una cuenta de Expo:
```powershell
npx eas-cli login
npx eas-cli build --platform android --profile preview
```
