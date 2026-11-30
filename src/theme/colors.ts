/**
 * Sistema de Diseño con Alto Contraste (`src/theme/colors.ts`)
 *
 * Combina cuatro pilares visuales para máxima legibilidad y jerarquía:
 * - Negro Metalizado (`#14161A`, `#1E222A`): fondo base de pantallas y navegación.
 * - Blanco Neblina (`#EEF1F5`, `#FFFFFF`): tarjetas de contenido, formularios e inputs.
 * - Gris Niebla (`#8C93A0`, `#D5DAE2`): textos secundarios, iconos inactivos y divisores.
 * - Naranja Fundido (`#FF5A1F`): acento 10% para CTA, pestaña activa, precios y selecciones.
 */

export const Colors = {
  // Negro Metalizado (Fondos oscuros y navegación)
  background: '#14161A',
  surfaceDark: '#1E222A',
  tabBar: '#14161A',
  borderDark: '#2A303C',

  // Blanco Neblina (Tarjetas principales e inputs)
  card: '#EEF1F5',
  input: '#FFFFFF',

  // Gris Niebla (Textos secundarios y bordes sobre claro)
  textSecondary: '#8C93A0',
  textMutedOnLight: '#5C6473',
  border: '#D5DAE2',

  // Tipografía de alto contraste
  textPrimary: '#F8F9FB',
  textOnLight: '#14161A',

  // Naranja Fundido (Acento 10%)
  accent: '#FF5A1F',
  accentMuted: 'rgba(255, 90, 31, 0.14)',
  accentBorder: 'rgba(255, 90, 31, 0.4)',
  accentText: '#FFFFFF',

  // Estados semánticos
  success: '#16A34A',
  successBg: 'rgba(22, 163, 74, 0.14)',
  successBorder: 'rgba(22, 163, 74, 0.35)',

  warning: '#D97706',
  warningBg: 'rgba(217, 119, 6, 0.14)',
  warningBorder: 'rgba(217, 119, 6, 0.35)',

  danger: '#DC2626',
  dangerBg: 'rgba(220, 38, 38, 0.14)',
  dangerBorder: 'rgba(220, 38, 38, 0.35)',

  neutral: '#64748B',
  neutralBg: 'rgba(100, 116, 139, 0.14)',
  neutralBorder: 'rgba(100, 116, 139, 0.35)',

  // Overlays y sombras
  backdrop: 'rgba(10, 12, 16, 0.75)',
  shadow: '#000000',
} as const;
