/** Public brand asset paths served from `frontend/public/brand/`. */
export const BRAND_ASSETS = {
  /** Full-resolution emblem (transparent PNG). */
  appIcon: '/brand/app-icon.png',
  /** Pre-downsampled for toolbar / compact chrome (~44–64px). */
  appIconSm: '/brand/app-icon-64.png',
  /** Favicon / tab icon (also `/favicon.ico`). */
  favicon32: '/brand/app-icon-32.png',
  appleTouchIcon: '/brand/apple-touch-icon.png',
  /** Rectangular triangular mesh field (no silhouettes). */
  meshBg: '/brand/mesh-bg.jpg',
} as const;

/** Wordmark / brand display typeface (loaded from Google Fonts in index.html). */
export const BRAND_FONT_FAMILY = "'Anta', sans-serif" as const;
