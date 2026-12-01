import { INITIALS } from '@/shared/canvas/logos/sources';
import type { ListItem } from './parseSheet';

/**
 * Stand-in companies for the empty canvas (CanvasFrame's `placeholder`): the
 * List or Grid drawn faded before a sheet is loaded, so a theme shows what it
 * looks like. A plain top 10, or a hundred under a minimal theme, which is
 * made for long rankings. Letters for logos, so nothing is looked up.
 */
export function placeholderItems(count: number): ListItem[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `placeholder-${i + 1}`,
    name: `Company ${i + 1}`,
    logoUrl: INITIALS,
    rank: i + 1,
    approximate: false,
  }));
}
