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
Para pruebas con un teléfono físico mediante Expo Go, ajusta `EXPO_PUBLIC_API_URL` con la IP local de tu computadora:
```env
EXPO_PUBLIC_API_URL=http://192.168.1.XX:8000/api/v1
```

### 4. Ejecución del Proyecto
```bash
# Iniciar servidor de desarrollo Expo
npx expo start

# Pruebas de reglas de negocio y dominio
npm run verify

# Verificación de endpoints de integración contra FastAPI
npm run verify:api
```
Escanea el código QR que aparece en la terminal con la cámara de tu teléfono (iOS) o la app Expo Go (Android).
