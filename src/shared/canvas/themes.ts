/**
 * Canvas themes shared by the canvas tools.
 *
 * Each theme's colours live in src/styles/theme-canvas.css as a
 * `.canvas-<id>` class of `--canvas-*` variables. `exportBg` is the same image
 * as that class's `--canvas-export-bg-image`, repeated here because the JPG
 * export has to fetch it and inline it as a data URL (see exportJpg.ts).
 */
export interface CanvasTheme {
  id: CanvasThemeId;
  label: string;
  /** The look the picker's Theme cards choose; Appearance picks its light or dark version. */
  family: CanvasFamily;
  appearance: CanvasAppearance;
  /**
   * Imitates the pre-revamp tools: their look and their layout (columns of
   * cards). Tools branch on this, never on the id. Shown as "Classic", so the
   * picker doesn't say Legacy, which is the New | Legacy switch's word for the old editor.
   */
  legacy: boolean;
  /**
   * Text only, like a printed list: no logos, cards or tiles, the numbers or
   * category names in the accent, and a centred title. Tools branch on this as
   * on `legacy` (Top List draws a numbered list, Market Map plain columns).
   */
  minimal: boolean;
  /** The export's background image, or '' for a flat `--canvas-bg`. */
  exportBg: string;
}

export type CanvasThemeId = 'dark' | 'light' | 'dark-legacy' | 'light-legacy' | 'minimal-light' | 'minimal-dark';
export type CanvasFamily = 'classic' | 'modern' | 'minimal';
export type CanvasAppearance = 'light' | 'dark';

/** The picker's Theme cards, in order. */
export const CANVAS_FAMILIES: { id: CanvasFamily; label: string }[] = [
  { id: 'classic', label: 'Classic' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'modern', label: 'Modern' },
];

/** The first is the default (and the fallback for an unknown id). */
export const CANVAS_THEMES: CanvasTheme[] = [
  { id: 'light-legacy', label: 'Classic Light', family: 'classic', appearance: 'light', legacy: true, minimal: false, exportBg: '/bg-light.jpg' },
  { id: 'dark-legacy', label: 'Classic Dark', family: 'classic', appearance: 'dark', legacy: true, minimal: false, exportBg: '/bg.jpg' },
  { id: 'light', label: 'Light', family: 'modern', appearance: 'light', legacy: false, minimal: false, exportBg: '/canvas-bg-light.jpg' },
  { id: 'dark', label: 'Dark', family: 'modern', appearance: 'dark', legacy: false, minimal: false, exportBg: '/bg.jpg' },
  { id: 'minimal-light', label: 'Minimal Light', family: 'minimal', appearance: 'light', legacy: false, minimal: true, exportBg: '' },
  { id: 'minimal-dark', label: 'Minimal Dark', family: 'minimal', appearance: 'dark', legacy: false, minimal: true, exportBg: '' },
];

/** Every theme id, e.g. to check a remembered theme still exists. */
export const CANVAS_THEME_IDS = CANVAS_THEMES.map((t) => t.id);

export function getCanvasTheme(id: CanvasThemeId): CanvasTheme {
  return CANVAS_THEMES.find((t) => t.id === id) ?? CANVAS_THEMES[0];
}

/** The theme of this family in this appearance. */
export function canvasThemeOf(family: CanvasFamily, appearance: CanvasAppearance): CanvasThemeId {
  return (CANVAS_THEMES.find((t) => t.family === family && t.appearance === appearance) ?? CANVAS_THEMES[0]).id;
}

/** The class that applies a theme's `--canvas-*` variables. */
export function canvasThemeClass(id: CanvasThemeId): string {
  return `canvas-${id}`;
}
