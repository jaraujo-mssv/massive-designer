# Top List

**Status:** Implemented in `src/tools/top-list/`. Bento Map (built first, at `/bento-map`) was merged into Top List on 2026-09-28. `/bento-map` now redirects to `/top-list`, and keeps any `?e=`.

## What it is

One tool that turns a spreadsheet of companies into a branded image. The layout is chosen automatically from the sheet:

- **Bento:** when the sheet has a value column, a **treemap** where each tile's **area is proportional to the company's value**. It follows the finviz market heatmap, with near-square tiles packed edge to edge, but with **no colour coding**. The only thing the map shows is relative size.
- **Grid:** otherwise, **equal tiles in rank order**, each with its rank number on the corner.

Both layouts use the same tiles and the same design system as Market Map: canvas themes, the title and subtitle header, the "Presented by" mark, and JPG export. Sizing is always automatic: `__SETTING__` and `__COLUMNS__` rows in a sheet are ignored.

## Spreadsheet format

One sheet, one header row. Headers aren't case-sensitive, and the aliases below also work.

A **grid** sheet (the usual top list):

| position | company | logo |
|---|---|---|
| 1 | Zyte | https://example.com/logos/zyte.png |
| 2 | Firecrawl | https://example.com/logos/firecrawl.png |

A **Bento** sheet, which is any sheet with a value column:

| name | logo | value |
|---|---|---|
| NVIDIA | https://example.com/logos/nvidia.png | 4.2T |
| Stripe | https://example.com/logos/stripe.png | 91.5B |
| Acme Robotics | https://example.com/logos/acme.png | ~$850M |

| Column | Required | Also accepted as | Notes |
|---|---|---|---|
| `name` | yes | `company` | Shown in a pill when there's room. |
| `logo` | yes | `logo url`, `logo_url` | A direct image URL (PNG, SVG, JPG) or a `data:` URL ([Logo Encoder](logo-encoder.md) makes one from any image). Square logos look best. A missing or broken logo shows the name's first letter. |
| `position` | no | `rank` | Grid order. Without it, the sheet's row order is used. Ranks are renumbered 1..N. |
| `value` | no | `valuation`, `market cap` | **Switches the layout to Bento when every company has a readable value.** A plain number or shorthand (`4.2T`, `91.5B`, `850M`, `12K`; `$`, `,` and spaces ignored), a leading `~`/`≈` for an estimate, a trailing `+` (`$7B+`, read as 7B), or a range (`$50-100M`, read as the midpoint). Open-ended values and ranges are shown as written. |

Other columns (`url`, `category`…) are ignored. Optional metadata rows follow the same convention as the other tools:

```
__TITLE__	AI Infrastructure
__DATE__	September 2026
```

Rules:

- **Layout switch:** Bento only when the value column exists and every company has a readable value. Otherwise it's the grid, and any value is shown under the company's name as written (for example `$7B+`, `$50-100M`), or nothing when the cell is empty. Before, one readable value was enough for Bento, and every row without one was dropped: "Top Stripe Acquisitions" showed 2 of its 11 companies.
- **Order:** Bento tiles are sorted by value, largest first. Grid tiles follow `position`, then row order.
- **Ignored metadata:** any other `__` row (`__COLUMNS__`, `__SETTING__…`), wherever it appears. Real top lists carry 25–36 of these; they no longer do anything.
- **Skipped rows:** a missing name, and in Bento a value that can't be read or is zero or less. The sidebar lists each one with its row number.
- **Duplicate names:** both rows are kept as separate tiles, and a warning is shown.
- **Currency:** Bento tiles show a compact value such as `$4.2T`. If the sheet's values use another symbol (such as `€`), that symbol is used instead.
- **Google Sheets:** the sheet must be shared as "Anyone with the link can view". Import by URL, or open `/top-list?e=<sheet id or url>`. The dashboard's "Open in editor" uses the `?e=` link.
- **Examples:** the Import section lists example sheets with **Load** and **Open** (`EXAMPLES` in `constants.ts`): the AI Infrastructure Bento sheet, and three top lists from the Master Spreadsheet (Top Frontier AI Labs, which has valuations and becomes a Bento map; Top 10 ETL Platforms; Top 10 AI SDRs; 10 Web Scraping APIs was removed in Nov 2026, when its sheet stopped being shared). They must stay shared as "Anyone with the link can view". Last, **100 AI Companies** (`public/top-list-examples/100-ai-companies.tsv`), a file in the repo rather than a sheet: a hundred AI companies numbered A to Z, with no values, to show the Minimal themes' long lists. Alphabetical so it can't be taken for a ranking; Google favicons as logos, like the sheets.

## Bento layout

A **squarified treemap** (Bruls, Huizing & van Wijk, 2000). It lays tiles out in rows, choosing each row so the tiles stay as close to square as possible. That's what gives the finviz look, and it keeps logos readable.

- Written in-house as a pure function in `utils/squarify.ts`: `(items sorted by value, rect) → rects`. It's about 60 lines, easy to test, and adds no dependency.
- **Area is linear in value**, so the map stays truthful. Square-root scaling would make the tail more readable but would misstate relative size, so it isn't used.
- **Gaps:** each tile is inset by half the gap after layout. The gap is 12 px. It takes proportionally more area from small tiles than from large ones: a minimum-size tile loses about 13% of its area, the largest about 5%. That's the trade-off for clearer separation between tiles.
- **Pixel snapping:** tile edges are rounded to whole pixels after layout, so neighbouring tiles share exact edges and the export has no hairline seams.
- The layout is recomputed from `(items, canvas size)` in a `useMemo`. It's instant, so there's no fit-and-measure loop like Market Map's.

### Minimum tile size

With real valuations, the gap between the biggest and smallest companies can be 1,000× or more, so some tiles would end up only a few pixels wide. Maps have few companies, so every company keeps its own tile, and no tile gets less than a minimum area (`utils/minArea.ts`):

1. Each tile's target area is `value / total × canvas area`.
2. The minimum is `minTileSide²`: 180 px for Square and 190 px for Horizontal, so every tile has room for its logo and value.
3. Tiles below the minimum are pinned at it, and the rest of the area is shared between the other tiles by value. This repeats until no new tile falls below the line.
4. If the minimums alone would take more than half the canvas, the minimum is lowered so the large tiles still dominate.

Enlarged tiles are no longer to scale, so the sidebar says how many there are. The minimum guarantees area, not width: a small tile at the end of a row can be a little narrower than `minTileSide` (about 121 px in testing), which still leaves room for a logo and value.

## Grid layout

`utils/grid.ts`: equal tiles in `ceil(√n)` columns (2×2, 3×3, 4×4…) and as many rows as needed.

- **Short last row:** when the last row isn't full, its tiles stretch to fill it. 10 companies read 4 + 4 + 2, with the bottom two tiles twice as wide.
- **Same content size everywhere:** every tile's logo and text are sized from a regular full-row tile, so the stretched bottom tiles don't look bigger than rank 1. Names still get the stretched tile's full width to fit in.
- **Rank (floating), Grid and List alike:** a circle in the text colour (`--canvas-text`) with the number in the canvas colour (`--canvas-bg`, 800): white with a dark number on Dark, dark with a light number on Light (it was brand red with a white number, which reads poorly when small). It floats over the item's top-left corner: 70% of it inside the item, 30% out over the gap (`RANK_INSIDE`). In List it's the Badge rank style; see List: columns and rank styles.
  - **Drawn by TileCanvas**, after every tile and row, so it sits above the neighbours it reaches over. Tiles and rows clip their content, so it can't be drawn inside them. It ignores clicks, so click-to-edit still reaches the item underneath.
  - **A rim** in `--canvas-bg` (6% of the diameter) sets it off from what it overlaps.
  - **Diameter:** `clamp(short side × 0.48, min, min × 2.1)` (`rankBadgeSize`), where `min` (`rankBadgeMin`) keeps a two-digit number at 0.68× the readable size for secondary text. The number is 0.56 of the circle with two digits and 0.66 with one. About 61 px on a Vertical grid of 10.
  - **Room:** the first row is laid out lower by the 30% that overhangs, clear of the header.
    - Tiles keep only their logo clear of the badge (`tileRankSize` caps it so the smallest logo still fits beside it), and the text under the logo always starts below it, so tiles lose no height to it.
    - A List row's logo starts at the padding when it sits below the badge, else beside it (`lead`).
- **Shared with Bento:** grid rects go through the same `insetAndSnap` as the treemap, with the same 12 px gap, and outer tiles are flush with the edges.

## List: columns and rank styles

`utils/list.ts` (`listRects`, `listRank`), picked in the Design panel under Layout. Columns are only for the List under Dark and Light; the legacy List keeps its own. Rank is for every theme's List: the legacy List draws the same four styles on its cards (see Legacy themes).

- **Columns:** Auto (the default) or One (`ListColumns`). Auto puts up to 16 companies in one column (`ONE_COLUMN_MAX`) and splits 17 or more into two, ranked down the left column first. One keeps any number in one column.
  - **Trade-off:** on Vertical, 16 rows are about 55 px tall, so names shrink below the readable size and the sidebar warns. One column holds about 13 rows on Vertical, 10 on Square and 7 on Horizontal at readable size. With One picked and more than 16 companies, the warning suggests Auto.
- **Values:** 1.15× the name's size (`VALUE_SCALE`), a little bigger than the name, as the value is what the list ranks by (it was 0.9×). On the right of the row in one column, under the name in two.
- **Rank:** four styles to compare, all in the theme's text colour:

| Style | Drawn | Number size | Room |
|---|---|---|---|
| Badge | the floating circle above (`RankBadge`) | as Grid | 30% overhang above the first row |
| Number | big plain numbers left of each row, right-aligned, in `--canvas-text` (TileCanvas) | `min(clamp(h × 0.62, primary × 1.5, primary × 4), h)` | a gutter before every row: the widest number plus 0.25 of its size after it and 0.15 before it |
| Tab | a full-height block along the row's left edge, `--canvas-text` with the number in `--canvas-bg` (ListRow) | `min(clamp(h × 0.42, primary × 1.4, primary × 2.6), h × 0.75)` | the tab: the widest number plus 0.35 of its size each side |
| Circle | a big circle inside the row before the logo, same colours (ListRow) | 0.56 of the circle for lists of 10 or more, else 0.66 | `min(inner height, clamp(h × 0.7, primary × 1.8, primary × 3.4))` |

  - **One size for the whole list:** `h` is the shortest row's height. The number, tab or circle takes at most 20% of the row's width (`MAX_RANK_SHARE`), so names keep room in two columns.
  - **Measured:** about 19pt on a phone for Number on a Vertical list of 10 in one column, and about 24pt in two columns, against 11–13pt for the Badge.
  - **The choice is remembered** like the layout (`top-list.columns`, `top-list.rank`). The Badge is the default until a style is picked. The Classic themes keep their own pick (`top-list.classic-rank`), Number until a style is picked.

## List layout: long names

`utils/list.ts` (`listFit`, `listRowContent`), drawn by `components/ListRow.tsx`.

- **One name size and one logo size for the whole list,** so every row matches: no big short name next to a small long one.
- **Long names are made room for in this order, all rows together:**
  1. The logos shrink, by at most 20%.
  2. The names shrink, 5% at a time, toward the phone-readable minimum (never below it to fit the width).
  3. A name that still doesn't fit at the end wraps onto two lines, balanced, when the row has the height for the extra line. The description and a value under the name keep their place. A wrapped name's pill becomes a rounded box.
  4. Only then is it cut with "…".
- **Trade-off:** one long name shrinks the whole list before anything wraps.
- **Example:** on Top 10 AI SDRs (Vertical, two columns), "Agent Frank (Salesforce)" doesn't fit even at 30 px with smaller logos. Every name goes to 30 px with logos of about 67 px (from 84). "ZoomInfo Copilot" then fits on one line, and "Agent Frank / (Salesforce)" wraps. Before this change, each row shrank on its own and both names were cut.

## Responsive tiles

Each tile picks how much to show based on **its own pixel size**, not the canvas size. That's what keeps the design working at both canvas sizes and for any number of companies.

Every tile aims to show **logo, name and value**: stacked, or side by side on wide tiles.

**Descriptions:** a name written like "Paystack · Payments across Africa (2020)" is split (`utils/splitName.ts`). "Paystack" goes in the name pill, and the rest goes under it in smaller regular type (`--canvas-text-70`, `max(11, name size × 0.75)`), on up to two balanced lines, then one shortened with "…".
- **Separators,** tried in this order: ` · `, ` | `, ` — `, ` – `; then ` - ` and ` / ` (spaced only, so "Zeta-Labs" and "A/B Labs" stay whole); then `, `, only when what follows is at least two words and isn't a company suffix, so "Prescience, Inc." stays whole.
- **The description only uses room left over** once the name is placed. It never makes the name smaller, and it's the first thing dropped.

- On small tiles the logo shrinks first, to make room for the two text lines.
- Text is only given up when the logo would fall below 32 px: the name first, then the value.
- With the minimum tile size this rarely happens. In testing with 12 companies, half of the Square tiles were held at the minimum (about 154 × 200 px), each with a 44–53 px logo, its name and its value.

- **Scaling:** logo size is the tile's short side × 0.34, kept between 44 and 160 px. The value's font size grows with the square root of the tile's area, kept between 20 and 56 px, and the name is 72% of that (at least 17 px). Big companies get visibly bigger type, and small ones stay legible.
- **Wide, short tiles** (width more than 2.2× height) place the logo to the left of the text instead of above it.
- **Names are shown in full.** `utils/measureText.ts` measures text with canvas `measureText` and the Outfit font, after `document.fonts.ready`, so fitting costs no DOM re-renders. In order of preference, a name gets:
  1. one line at the tile's name size;
  2. two lines, split at the word break that balances them best (`wrapTwoLines`), with the pill becoming a rounded box;
  3. the same two options at smaller sizes, 1 px at a time, down to 12 px.

  Each option must still leave room for a 32 px logo. Only a name that fits none of these, such as one very long word, is shortened with "…". In testing, every name on Top Frontier AI Labs (17 companies) showed in full at all three sizes.
- **Tiles are absolutely positioned `<div>`s with `<img>` logos**, not SVG. The existing JPG export (`modern-screenshot` plus the image proxy) then works exactly as it does in the other tools.

## Canvas and design

- **Sizes:** **Vertical 1080 × 1350** (default), **Square 1080 × 1080** and **Horizontal 1920 × 1080**.
- **Frame:** the title and subtitle header at the top and "Presented by" in the corner, same as Market Map. The treemap fills the rest of the canvas.
- **Empty canvas:** before a sheet is loaded, the chosen view and theme are drawn with stand-in companies ("Company 1"…, letters for logos; `utils/placeholder.ts`) at 40% opacity, under the "Import a spreadsheet to start / Load an example" prompt (CanvasFrame's `placeholder`). A top 10, or a hundred under Minimal, which is made for long rankings. It reports no legibility warnings and can't be downloaded.
- **Themes:** the shared theme list in `src/shared/canvas/themes.ts`: **Classic Light** (the default), **Classic Dark**, **Light**, **Dark**, **Minimal Light** and **Minimal Dark**. They're picked from a row of live preview cards; see Themes in [market-map.md](market-map.md). The legacy themes recreate the pre-revamp Top List; see Legacy themes below. The Minimal themes are a text-only list; see Minimal themes below. Under Dark and Light:
  - Tiles use `--canvas-card-bg` with no outline, only a 2 px `--canvas-border-15` stroke along the bottom, and the gaps show `--canvas-bg`.
  - **Logo wash (experimental):** behind the content, each tile shows its own logo scaled to cover the tile, blurred (18% of the tile's short side, 24–80 px), colour-boosted (`saturate(1.4)`) and at 25% opacity (`LOGO_WASH_OPACITY` in `Tile.tsx`), so the tile takes on the logo's colours and neighbouring tiles differ in shade. (It replaced an earlier 0–7% overlay whose strength came from the company name.) The blurred image overhangs the tile by twice the blur and is clipped, so the tint reaches the edges. It survives the JPG export.
  - The name sits in a pill that follows the theme: `--canvas-card-bg-2` fill and `--canvas-text` text, with no outline (a dark pill with light text on Dark, a light pill with dark text on Light). Its padding scales with the name's font size, and names are fitted to the width left inside the pill. The value is plain text in `--canvas-text-70` below it.
- **Logo contrast:** a dark logo on the Dark theme can disappear. Not built yet: logos sit directly on the tile, as in Top List. If it becomes a problem, add a per-theme logo chip.

## Legacy themes

Classic Dark and Classic Light (the theme's `legacy` flag; ids `dark-legacy` and `light-legacy`) draw the old Top List.

**Header:** the old one, with the title and subtitle centred and "Presented by" at the bottom right (`headerStyle="centered"` on `CanvasFrame`).

**List** (`utils/legacyList.ts`, `components/LegacyListRow.tsx`) is the old columns of full-width cards:

- **Card:** `--canvas-card-bg` fill, a 2 px `--canvas-border` stroke, 8 px radius and no logo wash.
- **Contents:** the logo, the name (400, `--canvas-text`) and the value in a pill (`--canvas-card-bg-2` fill, 1 px `--canvas-border-15`). The pill sits on the right in one column, and under the name in two or more.
- **Rank:** the four styles of the modern List, in the same colours (`--canvas-text`, the number in `--canvas-bg`), sized from the name size `f`. **Number** is the default.
  - **Tab:** a full-height block along the card's left edge, inside its stroke, rounded by its corners. Number `1.4f`, the tab the widest number plus 0.35 of its size each side.
  - **Circle:** the badge's circle (`1.52f`), inside the card before the logo.
  - **Number:** big plain numbers (`2f`) before each card, in a gutter inside the column.
  - **Badge:** floating over the card's top-left corner, as in Grid. Its diameter is `1.52f`. Cards are too short for the logo to sit under it, so the logo always starts beside it. The gaps make room for it.
  - A tab, circle or number column takes at most 20% of the column's width (`MAX_RANK_SHARE`). Without the badge, cards are a tile gap apart and nothing is kept clear above the first.
  - **Long names:** a name that would be cut even at its smallest beside the smallest logo, in a card too short for two lines, gets room from the tab, circle or numbers first. They shrink just enough, by up to 30% (`RANK_GIVE`), on every card. On Top Private AI Labs (12, two columns, Vertical), the numbers go from 60 to about 52 px so "Thinking Machines Lab" shows whole instead of "Thinking Machines L…".
  - **Too small to read anyway (shrunk):** a tab, circle or numbers take width the badge doesn't, so with them the cards also shrink until the longest name fits on one line at its smallest, instead of being cut. Horizontal Top 10 AI SDRs with a Tab cut "ZoomInfo Copilot" and "Agent Frank (Salesforce)" without this.
- **Columns:** 1 for up to 5 companies, else 2 (the old default). A 3rd only when cards wouldn't otherwise be readable and names still have room. Cards are ranked down, then across.
- **Height:** cards keep their natural height (never stretched) and the block is centred.
- **Sizes:** type and logos are the old proportions of the name size (logo `56/18`, value `13/18`). Padding and gaps follow the canvas width, as on the old 850 px canvas.
  - Readable names are bigger than the old 18 px. Spacing grown with them squeezed names to "Pa…" in two columns of values.
- **Name size:** as large as fits the height with every name on one line, up to 1.35× readable.
  - At readable size, the logo gives way first, down to `1.6f`.
  - Then names wrap to two lines when the card has the height.
  - A name that still doesn't fit shrinks on its own card, down to the readable size for secondary text (8pt on a phone), and only then is cut with "…".
  - A description line shows when there's room.
  - Only when even small logos don't fit does everything shrink below readable, which shows the legibility warning.
- **Measured on the examples (Vertical):** Top 10 AI SDRs and 10 Web Scraping APIs show every name in full. On Top Frontier AI Labs (17 companies, nine rows a column), a few long names are still cut.

**Grid and Bento** keep their arrangement, with the old card look (`legacy` on `Tile`):

- A full 2 px `--canvas-border` stroke (taken from the padding, so `tileContent`'s geometry holds) and 8 px radius.
- No logo wash and no name pill.
- The rank in a floating ring, as in the List (`RankBadge outlined`).

**Editing:** theme switches close any open edit popover.

## Minimal themes

Minimal Light and Minimal Dark (the theme's `minimal` flag; ids `minimal-light` and `minimal-dark`) draw a ranking as plain text, like a printed list: flat `#fff7f2` with ink type, or `#0a0a0f` with cream, and the brand red for the numbers. No background image.

- **Header:** centred, as the Classic themes'. The title is 1.6 times the list's names, taken as the list would draw them under the smallest title (the most they can be), so it always stays above them: a long ranking gets Market Map's Minimal title, 1.5–2× readable (60 px at 1080 wide) and at most a fifteenth of the height, and leaves the room to its names; a short one, whose names stop at 2× readable, keeps a big title, up to 3.6× (108 px) or an eighth of the height. The subtitle is half the title. Margins are the Classic ones.
- **Texture and credit:** an ASCII-character gradient in the accent falls from the top to the middle, and "Presented by" is centred at the very top, in a clearing of it, above the title (shared with Market Map; see Themes in [market-map.md](market-map.md)). The header still moves down onto a short list; the credit stays at the top.
- **Always List**, whatever the View (`utils/minimalList.ts`, `components/MinimalListRow.tsx`). The View, Columns and Rank controls are hidden; a **Show Company Logos** switch takes their place, off by default and remembered (`top-list.minimal-logos`).
- **Row:** the rank right-aligned in a gutter (Outfit 700, `--canvas-red`), the name (400, `--canvas-text`), and the value, when the sheet has one, right-aligned in `--canvas-text-dim` at 0.85 of the name. Descriptions aren't shown.
- **Logos:** off by default, so none are looked up: no low-res warning, and Download doesn't wait for logos. Switched on, each row gets the company's logo between the rank and the name, 1.1 names square and 0.4 names before the name, centred on its line, looked up as in the other themes (initials until one draws). Every row keeps that room, so names come out a little smaller: Top Frontier AI Labs (17 rows, Vertical) drops from readable to about 9.6pt.
- **Columns:** rows fill each column top to bottom, ranked down the first column first, in 1 to 5 columns: as many as gives the biggest names (fewest columns within 2%). Each column is as wide as its own longest row, so one long name only widens its column. Columns are spread up to 4 names apart and the block is centred, with the header just above it.
- **Name size:** one size for every name, as big as fits the height (rows 1.5 names tall) and width, up to 2× readable. Only when it gains more than 15% does a long name shrink on its own, never below 0.8 of the others.
- **Measured (Vertical):** a hundred names lay out in four columns of 25, like a printed "top 100", under a 60 px title, at about 22 px (7.4pt on a phone; five long names at 18 px), below readable, so the legibility warning shows. Ten names with values (Top 10 AI SDRs) fill one column at about 58 px, held by the height, under a 96 px title.

## Sidebar

It uses the shared **Design** panel, with no spreadsheet switch because sizing is always automatic:

- **Size:** Vertical / Square / Horizontal
- **Theme:** a sideways-scrolling row of theme cards, each a live preview (`components/ThemePreview.tsx`)
- **Layout:** List / Grid; under List, **Columns** (Auto / One; Dark and Light only) and **Rank** (Badge / Number / Tab / Circle). Under Minimal, only **Show Company Logos**
- **Remembered:** the theme, the layout, the List's columns and rank style (the Classic themes' apart), and the version (New, the default, or Legacy) are kept in the browser (`top-list.theme`, `top-list.layout`, `top-list.columns`, `top-list.rank`, `top-list.classic-rank`, `top-list.minimal-logos`, `top-list.version`), so the tool opens as it was left. See Themes in [market-map.md](market-map.md).
- **Show "Presented by":** a switch
- **Data:** the company count and which layout was chosen, skipped rows with reasons, duplicate names, and (Bento) how many tiles are shown at minimum size
- **Import:** CSV/TSV file, Google Sheets URL, a column hint, and the Examples list (Load / Open); shown only while no list is loaded
- **Unload list:** in the Data section once a list is loaded. It clears the canvas, resets the title and subtitle, brings Import back, and drops `?e=` from the address so a refresh doesn't reload the sheet
- **Export:** Download JPG

There's no edit mode or drag and drop: the spreadsheet is the source of truth. The title and subtitle are still editable on the canvas. The old Top List's edit mode, TSV export, Thumbnail layout and sliders were removed in the merge.

## Files

```
src/tools/top-list/app/
  App.tsx                 state, loading, unload, export
  constants.ts            per-size presets, example sheets
  components/
    TileCanvas.tsx        picks the layout, places and renders the tiles, then the floating rank badges
    Tile.tsx              logo, name pill, value, logo wash (or the legacy card look); RankBadge
    LegacyListRow.tsx     legacy themes: a List card with logo, name, value pill
    ThemePreview.tsx      the mini list on each theme card
  utils/
    parseSheet.ts         header aliases, layout switch, ordering
    legacyList.ts         legacy themes: the List's columns of cards and their sizes
    minArea.ts            proportional areas with a minimum tile size (pure)
    grid.ts               equal-tile grid with a stretched last row (pure)
    value.ts              parses "4.2T" / "$1,200" → number; formats back to compact form
    tiers.ts              tile size → logo size, font sizes, what fits
```

Shared with Market Map, in `src/shared/canvas/`: `CanvasFrame` (canvas, header, empty state), `SheetSidebar` (the whole sidebar), `useSheetLoader` (`?e=`, loading, unload), `sheetText` (metadata rows, header aliases), `sizes`, `squarify`, `measureText`, `DesignPanel`, `PresentedBy`, `exportJpg` and `themes`. See [market-map.md](market-map.md).

Also: the route in `src/router/index.tsx` (plus the `/bento-map` redirect) and the nav link in `Header.tsx`.

## Decisions

1. **Sizes:** Square 1080 × 1080 and Horizontal 1920 × 1080. (Square was the default until the merge; see 6.)
2. **Small companies:** keep their own tiles, with a minimum tile size.
3. **Tile text:** logo, name and value only. No share of the total.
4. **Grouping:** out of scope for now. An optional `group` column could add sector groups later without breaking three-column sheets.
5. **Merged into Top List** (2026-09-28): one tool named Top List, switching to Bento automatically when there's a value column, with sizing always automatic.
6. **Vertical size:** 1080 × 1350, the default.
7. **Grid:** equal tiles in 2×2 / 3×3 / 4×4 grids, with a short last row stretched, and a rank number in each tile's corner (later made lighter and smaller).
8. **Removed:** the old Top List's edit mode, TSV export and Thumbnail layout.
9. **Examples:** a few picked sheets, not a live list from the Master Spreadsheet.
