import type { Example } from '@/shared/canvas/SheetSidebar';

/**
 * Example sheets listed under Import, each with Load and Open. They come from
 * the Master Spreadsheet's Market Maps tab and must stay shared as "Anyone
 * with the link can view", or Load fails.
 */
export const EXAMPLES: Example[] = [
  {
    label: 'AI Agents',
    hint: '15 categories · 88 companies',
    url: 'https://docs.google.com/spreadsheets/d/1FIKHTxeVvbE89HJ7qIrbyl4fc9TpbqvanrPitDs61Xk/edit',
  },
  {
    label: 'LLM Search Stack',
    hint: '10 categories · 44 companies',
    url: 'https://docs.google.com/spreadsheets/d/1hgMyGkGtOg6850S59g3qW-Abz7McdwdiWsZutC6pnfs/edit?usp=sharing',
  },
  {
    label: 'Agentic Browser',
    hint: '8 categories · 87 companies',
    url: 'https://docs.google.com/spreadsheets/d/1A8zoXPQ46Y_WEUVEF26IIZFVJg-Vj6cqAmcWEvovYrc/edit',
  },
  {
    label: 'AEO & GEO',
    hint: '4 categories · 43 companies',
    url: 'https://docs.google.com/spreadsheets/d/1DtW2uRLxWxgBNEdrJ_ypSVG6rJ66763hzSisdF3rZ-I/edit',
  },
  {
    label: 'YC Summer 2026',
    hint: '13 categories · 234 companies',
    url: 'https://docs.google.com/spreadsheets/d/19PN8sjZEkJ5IBb17eW39x6wDXLKOEUiS7I2up4J5bl0/edit?usp=sharing',
  },
];
