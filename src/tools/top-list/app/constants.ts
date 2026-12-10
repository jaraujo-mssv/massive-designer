import type { FrameSpacing } from '@/shared/canvas/CanvasFrame';
import { CANVAS_SIZES, CanvasSizeId, DEFAULT_CANVAS_SIZE, FRAME_SPACING, TILE_GAP } from '@/shared/canvas/sizes';
import type { Example } from '@/shared/canvas/SheetSidebar';

export type TopListSizeId = CanvasSizeId;
export const SIZES = CANVAS_SIZES;
export const DEFAULT_SIZE = DEFAULT_CANVAS_SIZE;

export interface SizePreset extends FrameSpacing {
  /** Bento only: smallest tile side, so every tile keeps room for its logo and text. */
  minTileSide: number;
  tileGap: number;
  /** The Classic themes' (theme.legacy) margin, in place of `sitePadding`: the brand's safe area. */
  classicSitePadding: number;
}

export const PRESETS: Record<TopListSizeId, SizePreset> = {
  vertical: { ...FRAME_SPACING.vertical, minTileSide: 180, tileGap: TILE_GAP, classicSitePadding: 80 },
  square: { ...FRAME_SPACING.square, minTileSide: 180, tileGap: TILE_GAP, classicSitePadding: 80 },
  horizontal: { ...FRAME_SPACING.horizontal, minTileSide: 190, tileGap: TILE_GAP, classicSitePadding: 96 },
};

/**
 * Example sheets listed under Import, each with Load and Open. The top lists
 * come from the Master Spreadsheet's Top Lists tab. They must stay shared as
 * "Anyone with the link can view", or Load fails. The last is a file of ours
 * (public/top-list-examples/), a hundred companies A to Z to show the Minimal
 * themes' long lists: no ranking, so it can't be taken for one.
 */
export const EXAMPLES: Example[] = [
  {
    label: 'AI Infrastructure',
    hint: 'Bento',
    url: 'https://docs.google.com/spreadsheets/d/1RPXro_8DAOgbYXVb01TXDqMkEk2NHdY_CbM7Jp2DExM/edit?usp=sharing',
  },
  {
    label: 'Top Frontier AI Labs',
    hint: 'Bento, from valuations',
    url: 'https://docs.google.com/spreadsheets/d/1YzwSpmhVROdUBmNX1--VVv3IbxyaF9IJp0u-j7y_da4/edit?usp=sharing',
  },
  {
    label: 'Top 10 ETL Platforms',
    hint: 'Grid',
    url: 'https://docs.google.com/spreadsheets/d/1mLRdLKbJfgKb7hCjIE_XK5M5eFaxa80GMKakBYB4icc/edit',
  },
  {
    label: 'Top 10 AI SDRs',
    hint: 'Grid',
    url: 'https://docs.google.com/spreadsheets/d/1cdGR4qskMaQtDY0cIVhYozRdQdNCjEUa-QEZM6egST4/edit?usp=sharing',
  },
  {
    label: '100 AI Companies',
    hint: 'A to Z, for Minimal',
    url: '/top-list-examples/100-ai-companies.tsv',
  },
];
