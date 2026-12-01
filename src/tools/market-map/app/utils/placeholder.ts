import { INITIALS } from '@/shared/canvas/logos/sources';
import type { Category } from './parseSheet';

/** Companies per stand-in category: a typical map, and a hundred companies for a minimal theme. */
const SIZES = [8, 5, 7, 4, 6, 5, 7, 4];
const MINIMAL_SIZES = [12, 8, 10, 6, 9, 7, 11, 8, 6, 9, 7, 7];

/**
 * Stand-in categories for the empty canvas (CanvasFrame's `placeholder`): the
 * map drawn faded before a sheet is loaded, so a theme shows what it looks
 * like. Letters for logos, so nothing is looked up.
 */
export function placeholderCategories(minimal: boolean): Category[] {
  let n = 0;
  return (minimal ? MINIMAL_SIZES : SIZES).map((size, c) => ({
    id: `placeholder-${c + 1}`,
    name: `Category ${c + 1}`,
    companies: Array.from({ length: size }, () => {
      n += 1;
      return { id: `placeholder-company-${n}`, name: `Company ${n}`, logoUrl: INITIALS };
    }),
  }));
}
