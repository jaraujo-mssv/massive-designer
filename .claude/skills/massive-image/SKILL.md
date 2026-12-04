---
name: massive-image
description: Make, edit or render a Massive static image in this repo's Images tool (HTML image projects under public/image-projects). Use when the user asks for a static image, still, social image, post graphic, LinkedIn or X post image, LinkedIn carousel (document post), link preview / OG image, YouTube thumbnail, LinkedIn cover, email header, web banner or ad, profile card, or a still version of a video for the Images tab, or wants an image turned into a reusable template. Not for printed pieces or roll-up banners (massive-print). Covers the project format, editable fields, the Massive house style, rendering to JPG, and where files go.
---

# Massive image

Static images in this repo are **one HTML page per image**. They're listed in the Images tab (`/images`), where
anyone can edit their fields and download a JPG, and rendered locally with Playwright. They build up into a library
of references and templates, so write each one to be reused: clean markup, the house tokens, and real fields.

## Where things live

- `public/image-projects/<id>/`: one project per image.
  - `index.html`: the page. The image is `#canvas` at its exact size.
  - `meta.json`: catalogue entry and fields (see below).
  - `assets/`: photos, backgrounds and icons the page uses, referenced by relative path. Tracked and deployed.
  - `thumb.jpg`: written by `image:render`, shown in the Library.
- `public/image-projects/_brand/`: `massive.css` (tokens, fonts, reset, `#canvas` base, `.m-dotgrid`, `.m-bg-dark`), the
  shared logos (`logo-massive.svg`, `icon-massive.svg`, `icon-massive-white.svg`, `linkedin.svg`, `linkedin-in.png`) and
  backgrounds: `bg-dark.jpg` (the Market Map dark canvas), `bg-network-map.webp` (the old site's network map, edges
  faded to transparent) and `bg-globe.jpg` (Earth at night; darken it under type). Link them as `../_brand/…`.
  `jason-15k-network` shows all of them plus the world map behind one `bg` select field. `flags/` holds every
  country's flag (`<iso>.svg`, 4:3, flag-icons, MIT). `fonts/Caveat.ttf` is the handwriting face (OFL) and `brush.svg`
  the red brush stroke behind a highlighted word; the hiring templates use both.
- `public/image-projects/_lib/`:
  - `image-kit.js`: field binding. Every page includes it, as its last script.
  - `confetti.js`: `massiveConfetti(layer, { mode: "burst" | "cannons", count, at, x, y })`, the video confetti frozen at one moment.
  - `world-paths.js`: `WORLD_PATHS` (country outlines as `[iso, pathData]`) on a `WORLD_MAP.w × WORLD_MAP.h` Mercator canvas,
    from massive-new-landing. Fill them with `Path2D` for maps; `jason-15k-network` draws them as a background.
  - `flags.js`: `massiveFlag("Ukraine")` → `../_brand/flags/ua.svg` (English name, short form like USA/UK, or ISO code;
    null if unknown). The `welcome-*` cards derive their country pill's flag from a `country` text field with it.
  - `icons.js`: Lucide line icons by name; `<svg data-icon="code">` then `massiveIcons(document)`. Offer them as a select
    field of icon names.
  - `arrow.js`: `massiveArrow(svg, noteEl, [x, y])` draws the hand-drawn arrow from wherever a handwritten note ends to a
    canvas point; the svg covers the canvas with the canvas-size viewBox.
- `public/image-projects/_hiring/` and `_prague-crawl/`: the photos, styles and helpers one family of images shares
  (the hiring posts; the Prague Crawl event's own look). Link them as `../_hiring/…`, like `_brand/`.
- `public/image-projects/categories.json`: the themes the Library groups by, in order (see Organising).
- `public/image-projects/planned.json`: Planned entries, images to make next (see Organising).
- `public/image-projects/index.json`: the tab's catalogue. **Regenerate with `npm run image:index` after any change.**
  The same command rewrites `public/llms.txt`, the guide AI chats read to make images by link.
- `output/images/<id>.jpg`: renders (gitignored).

## Commands

| Command | Does |
|---|---|
| `npm run image:new <id> "<Title>" -- [--format=portrait\|square\|landscape\|vertical\|x\|og\|youtube\|linkedin-cover]` | Scaffold a blank project (1080×1350, 1080×1080, 1920×1080, 1080×1920, 1200×675; link preview 1200×630, YouTube thumbnail 1280×720, LinkedIn company cover 1128×191) |
| `npm run image:new <id> "<Title>" -- --size=<W>x<H>` | Any other size (email header, web banner, ad). It shows under "Other" in the tab |
| `npm run image:new … --light` | Start on the light register (`#canvas.soft-orange` + `.m-linegrid`) instead of the dark one |
| `npm run image:new <id> "<Title>" --from=<id>` | Start from an existing project (page, assets, fields); records it as `template` |
| `npm run image:new … --category=<id>` | Set the category while scaffolding |
| `npm run image:new -- --plan=<planned-id>` | Start a Planned entry: its id, title, category, series, template and first format; it leaves `planned.json` |
| `npm run image:render <id…> \| --all` | Render to `output/images/<id>.jpg` at 2× and refresh `thumb.jpg` |
| `npm run image:render <id> --fields '<json>' --name <out>` | Render with overridden fields (no thumb change) |
| `npm run image:render <id…> -- --pdf <name>` | Also join the renders, in order, into `output/images/<name>.pdf` (one page each, same size): a LinkedIn document carousel |
| `npm run image:index` | Rebuild `index.json` for the tab |

## meta.json

```json
{
  "id": "jason-15k-grid",
  "title": "Jason 15K: Grid",
  "description": "One line on what it is; shown under the fields.",
  "group": "massive",
  "category": "milestones",
  "template": null,
  "series": "Jason 15K",
  "status": "draft",
  "tags": ["jason", "linkedin", "milestone"],
  "source": "video-projects/jason-15k-grid",
  "width": 1080,
  "height": 1350,
  "fields": [
    { "id": "name", "label": "Name", "type": "text", "default": "Jason Grad" },
    { "id": "photo", "label": "Photo", "type": "image", "default": "assets/jason.jpg" },
    { "id": "confetti", "label": "Confetti", "type": "toggle", "default": true }
  ]
}
```

- `group`: `"massive"` for a finished, one-off image; `"templates"` for one meant to be filled in again (a speaker card,
  a hire announcement). A template's defaults should read as a good example, not as placeholder text.
- `category`, `template`, `series` and `status`: see Organising.
- `width` and `height` must match `#canvas`.
- `scale` (optional): `1` to download at exactly `width`×`height` (the tab's Download JPG, the image link and
  `image:render`), for platforms that want the exact size, such as link previews. Leave it out for 2×.

## Organising

The Library groups, filters and sorts on these, so set them on every image:

- `category`: the theme, one id from `categories.json`: `hiring`, `team`, `milestones`, `product`, `events`, `content`,
  `partners`, `seasonal`. Add a category there (with a label and a one-line description) rather than inventing one in a meta.
- `template`: the template project the image is built on (`hiring-photo-square`, `welcome-template`), or null for a one-off.
  `image:new --from` fills it in. Templates themselves (`group: "templates"`) leave it out.
- `series`: one campaign or set inside a category ("Open roles", "Welcome to Massive", "Jason 15K").
- `status`: `draft` while it's being made, `ready` once approved, `posted` once it's out, `archived` once it's no longer
  current: it leaves the Library and llms.txt, but its links still render. (`planned` is for Planned entries only.)
- `format` (portrait, square, landscape, story) and the last update are worked out by `image:index`.

`image:index` warns about an unknown category, a `template` that isn't a project, or an unknown status.

**Planned entries** are images to make next, kept in `planned.json`:
`{ id, title, category, template, series?, formats: ["portrait", "square"], brief, tags }`. `template` is a project id,
`video:<id>` for a still of a video, or `new` for a layout still to design. They show in the Library as dashed
placeholders with their brief and the `--plan` command that starts them.

**The hiring posts** are square: "We’re hiring", the role on the red brush stroke, a handwritten note (pinned by its
bottom, so a second line grows upward) and the ink wordmark bottom left, built on `hiring-photo-square` (`hiring-benefits-square` keeps its own perks layout). They share their photos: `_hiring/<name>.webp`,
offered as the photo field's ready-made options, and `_hiring/hiring.js`, which holds each photo's settings (`seam`:
where its empty left side ends, as a % of the canvas; `shift`: px to slide it right when its subject sits too far left;
`arrow`: the canvas point the note's arrow lands on; `zoom`, optional: scales it from its bottom edge, so a head reaches
the top of the text) and applies them to whichever photo is picked. Each post's `gap`
slider moves the red stroke away from the headline, on top of the page's own margin. `hiring-an-square` also has a
`headlineSize` slider, and keeps lines broken by hand on one line at any size. A new hiring photo
goes in `_hiring/` with its prompt as `<name>.txt`, an entry in `HIRING_PHOTOS` and an option in each hiring meta.json.
Generate it with the same recipe as the prompts there: subject in the right 60%, an empty bright left 40%, one
Massive-red accent, no text.

## Fields

Fields are the editable parts. **`meta.json`'s defaults are the source of truth**: image-kit applies them on load.
Still write the same text into the markup, so the page reads correctly in an editor. Bind them in markup:

- `data-field="name"` sets the element's text. Several elements can share one field (`15K` in a headline and a chip).
  A line break in the value shows as one: Enter in the sidebar, Shift+Enter on the canvas, `%0A` in a link.
- `data-field-src="photo"` sets an `<img>` src. Image defaults are paths relative to the page; uploads arrive as data URLs.
  An image field can also list ready-made photos as `options` (`[{ "value": "../_hiring/cafe.webp", "label": "Café" }]`):
  the tab shows them as thumbnails above Upload, and links accept one by its label (`photo=Café`).
- `data-field-show="confetti"` hides the element when the toggle is off.
- **Select** fields (`"type": "select"`, `"options": [{ "value": "map", "label": "World map" }, …]`) pass the chosen
  `value` to the page; switch layouts with it in `onFields` (e.g. set `#canvas[data-shape]` and key CSS off it).
- **Range** fields (`"type": "range"`, `"min"`, `"max"`, optional `"step"` and `"unit"`, a number as `default`) are a
  slider in the tab and pass the page a number; use it in `onFields`, usually as a CSS variable (see `hiring-photo-square`).
- **Derived visuals**: anything computed from values, such as a canvas drawing or a fitted layout, goes in
  `window.onFields = async (values) => { … }`. It runs after every update, after fonts and images have loaded.
  See `jason-15k-network`, which draws the dotted number from the `short` field.

Make a field of anything someone would plausibly change: names, roles, numbers, headlines, photos, optional
decoration. Leave structure and brand marks fixed. Use CSS `text-transform` for case, not the field's value.

**Every image can be made from a link**, by people and by AI chats:
- `/images?template=<id>&<field>=<value>` opens it filled in (the tab's address bar always has this form), and
  `/api/render/<id>.jpg?<field>=<value>` returns the JPG.
- `public/llms.txt` teaches AI chats to build these links, from each field's `label`, `type`, `default`, `options`
  and `hint`. So for a template:
  - Give each field a short `"hint"` saying how to fill it: length, what it controls, when to pick an option. For
    example `"The post's title. Two or three lines; about 60 characters reads best."` It shows under the field in
    the tab too.
  - Make sure a long value still fits (fit the text in `onFields`), since an AI won't see the result before the
    person does.
- **Field ids can't be reserved URL names:** `template i q g s v c st f t id scale download`. `image:index` warns if
  one is.
- **The "Use with AI" prompt lists each template's fields** as `id (type, hint)`, so keep hints to a short phrase
  ("About 60 characters", "Strong for bright photos").

## House style

Follow `brand/BRAND.md` (registers, colours, type, the mono rule, sizes by channel); `brand/assets.md` says which
logo and background to use. The tokens are in `_brand/massive.css`. In an image:
- **Dark** (the default): `#canvas` as is, with `.m-dotgrid` or `<img class="m-bg-dark" src="../_brand/bg-dark.jpg">`,
  red accents, logo `../_brand/logo-massive.svg`.
- **Light:** `<div id="canvas" class="soft-orange">` (or `light`) with `.m-linegrid`, white cards with an ink border,
  ink type, `--m-paper-red` accents, logo `../_brand/logo-massive-positive.svg`. Not cream, and not `--m-red-deep`
  (legacy).
- **Type:** Outfit for everything, labels and eyebrows included; JetBrains Mono only for code (CLAUDE.md rule 4).
  `image:render` warns about mono anywhere else; `npm run design:mono -- image-projects/<id>` checks one page. Many
  older images use mono eyebrows; don't copy that.
- **Patterns:** 900-weight display type with tight negative tracking, uppercase tracked Outfit eyebrows and labels, the
  dot grid or the line grid, and red corner brackets.

A still of an existing video should be its final frame, held: copy the composition's CSS and set each element to where
its timeline leaves it. Drop anything that only exists in motion (glows that fade out, shockwaves). Where a moment
reads better than the end state, freeze it; confetti is the usual one. Pick its `at` and origin so it frames the type
and doesn't cover it.

## Export rules

The tab exports in the browser with modern-screenshot; `image:render` uses Playwright. Both must match, so:
- **Don't use `backdrop-filter`**: it doesn't come through the export. Use a solid rgba fill.
- Give `#canvas` its own background color (light pages included). The tab exports with that color as the JPG's ground;
  it only falls back to `#0a0a0f` when the canvas is transparent.
- Load fonts and images only through `massive.css` and local `assets/`. No other remote URLs, so nothing taints or misses the export.
- Draw canvases at 2× (`width`/`height` attributes double the CSS size, plus `setTransform(2,0,0,2,0,0)`).

## Workflow

1. `npm run image:new <id> "<Title>"` (or `--from=` a close existing image, or port from a video project).
2. Write `index.html` and `meta.json`, copying any assets into `assets/`.
3. `npm run image:render <id>` and **look at `output/images/<id>.jpg`**. Compare it against the source if there is one
   (a video's `snapshots/`). Iterate.
4. `npm run image:index`, then check it in `/images`: edit a field, then Download JPG.

**A LinkedIn carousel** (a document post) is a series of portrait images, one project per page
(`<name>-01`, `<name>-02`, …) with the same `series` in `meta.json`. Start page 2 onwards `--from` page 1 so they share
the layout, then `npm run image:render <name>-01 <name>-02 … -- --pdf <name>` and post `output/images/<name>.pdf`.

**An image for a person’s own post** (the Social Posts queues): decide whether to capture, build or generate it with
[post-images.md](post-images.md) before making anything.
