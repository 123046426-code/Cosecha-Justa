/**
 * COSECHA JUSTA — Colores
 *
 * Capa 1 · `brand`:    los 4 colores oficiales. NO modificar los HEX.
 * Capa 2 · `derived`:  tonalidades derivadas (documentadas en docs/design-system.md).
 * Capa 3 · `colors`:   tokens SEMÁNTICOS. Los componentes deben usar SOLO esta capa.
 */

// ─── Capa 1 · Colores oficiales ──────────────────────────────────────────────
export const brand = {
  gold: '#D09238', // Dorado
  green: '#295838', // Verde bandera
  brown: '#A3713E', // Café
  cream: '#F9FAF4', // Blanco cálido
} as const;

// ─── Capa 2 · Colores derivados ──────────────────────────────────────────────
export const derived = {
  green: {
    soft: '#E3ECE5', // fondos tintados, chips, estado "éxito"
    muted: '#6F8F79', // detalles decorativos (NO para texto)
    dark: '#1B3D27', // estado presionado del botón primario
  },
  gold: {
    soft: '#F6E8CF', // fondos de aviso / destacados
    pressed: '#C28430', // estado presionado del botón dorado
    dark: '#8F5F12', // texto o icono dorado sobre fondo claro (5.25:1)
  },
  brown: {
    soft: '#EFE3D3', // fondos de superficies "tierra"
    dark: '#7A5229', // texto o icono café sobre fondo claro (6.52:1)
  },
  neutral: {
    white: '#FFFFFF', // superficie de tarjetas
    surfaceMuted: '#F0F2E8', // fondos secundarios, skeletons
    border: '#DADCCF', // separadores y bordes decorativos
    borderInput: '#858F81', // borde de campos de formulario (≥3:1)
    disabledBg: '#E4E7DC',
    ink: '#1F2A22', // texto principal (verde casi negro)
    inkSoft: '#55615A', // texto secundario
    inkMuted: '#6B756D', // texto terciario / placeholders
    inkDisabled: '#98A199', // texto deshabilitado
  },
  error: {
    base: '#B3372E',
    soft: '#F8E1DE',
  },
  // Fondos suaves para las ilustraciones de categoría (detrás del emoji del producto)
  category: {
    frutas: '#FBE4D8',
    verduras: '#E3ECE5',
    cereales: '#F6E8CF',
    carne: '#F2DDD3',
    lacteos: '#EAF0F2',
    huevos: '#FBF0D4',
    otros: '#EFE3D3',
  },
} as const;

// ─── Capa 3 · Tokens semánticos (usar en componentes) ───────────────────────
export const colors = {
  background: brand.cream,

  surface: {
    default: derived.neutral.white,
    muted: derived.neutral.surfaceMuted,
    brand: brand.green,
    tint: derived.green.soft,
    accent: derived.gold.soft,
    earth: derived.brown.soft,
  },

  text: {
    primary: derived.neutral.ink,
    secondary: derived.neutral.inkSoft,
    muted: derived.neutral.inkMuted,
    disabled: derived.neutral.inkDisabled,
    onBrand: brand.cream, // sobre verde bandera (7.85:1)
    onAccent: derived.neutral.ink, // sobre dorado (5.56:1)
    link: brand.green,
    accent: derived.gold.dark,
    earth: derived.brown.dark,
  },

  border: {
    default: derived.neutral.border,
    input: derived.neutral.borderInput,
    focus: brand.green,
    error: derived.error.base,
  },

  action: {
    primary: {
      background: brand.green,
      pressed: derived.green.dark,
      text: brand.cream,
    },
    accent: {
      background: brand.gold,
      pressed: derived.gold.pressed,
      text: derived.neutral.ink,
    },
    disabled: {
      background: derived.neutral.disabledBg,
      text: derived.neutral.inkDisabled,
    },
  },

  feedback: {
    success: { foreground: brand.green, background: derived.green.soft },
    warning: { foreground: derived.gold.dark, background: derived.gold.soft },
    error: { foreground: derived.error.base, background: derived.error.soft },
    info: { foreground: derived.brown.dark, background: derived.brown.soft },
  },

  overlay: 'rgba(31, 42, 34, 0.5)',
} as const;

export type Colors = typeof colors;
