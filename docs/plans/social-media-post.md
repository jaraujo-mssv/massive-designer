# Social Posts

**Status:** Implemented (2026-12-03) in `src/tools/social-media-post/`. The route is `/social-media-post`, dev server only, and the nav calls it Social Posts.

## What it's for

The ghostwriters keep their LinkedIn posts in Google Sheets, one per writer, and each post's Asset cell (column K) should hold a Drive link to its image. This page lists every post in the sheets and shows where each image stands, so nothing is missed before its date.

How to decide what an image should be is in `.claude/skills/massive-image/post-images.md`.

## Using it

1. **Counts** on top: To make, Blocked, Ready to upload, Ready to link, Linked, No image. Click one to filter by it.
2. **Filters** in the sidebar: search, author, writer, week, status, tier and method. They stay in the URL.
3. **The list** goes by date: scheduled first, then posts without a date, then live and past ones.
4. **A post's panel** has the draft, the notes, the sources and the image with its download. After uploading the image to Drive, paste its link there and save. Then **Copy link** and **Open cell K…** take it to the sheet.
5. **Refreshing a sheet:** ask Claude to sync it, or drop the sheet's CSV (File → Download → CSV) on the page. The writer is recognised from the rows.

**Flags:** scheduled within 3 days and not linked; draft changed since the image was made; Red and not cleared; sent back; a snapshot older than a day; a plan entry whose row is gone.

## Where an image stands

Worked out, never set by hand (`imageState` in `app/state.ts`), in this order:

| State | When |
|---|---|
| Linked | Asset has a link |
| No image | Asset says `none`, the post is Killed or a text post, or the plan's method is `none` |
| Ready to link | A Drive link is saved in the plan |
| Ready to upload | The plan's file exists |
| Blocked | The plan has a blocker |
| To make | Anything else |

## The data

The sheets are private, and so is everything from them: it all lives in the gitignored `output/social/`, and no post text, names or links are in `src/`.

- `config.json`: each writer's id, name, sheet id and tab.
- `sheets/<writer>.csv`: the latest snapshot. Its file date is when it was taken.
- `plan.json`: our layer over a post (method, concept, project, file, Drive link, blocker, note, and a hash of the draft the image was made from). Its keys name the post, `writer/week/author/post` (`key.ts`), so entries follow rows that move. The writer is the sheet's, since a cell can be wrong.
- `<author>/<sheet letter><row>-<slug>.jpg`: the finished images. `in/`: photos people send.

## The API

`dev-api.ts` is a Vite plugin with `configureServer` only, so no build has it.

- `GET /api/social-posts`: the sheets, the plan, and which of its files exist.
- `GET /api/social-posts/file?path=&w=&download=`: an image, confined to `output/social/`.
- `POST /api/social-posts/plan`: a post's Drive link or blocker, or the accepted draft. A link must be a Drive link.
- `POST /api/social-posts/sheet`: a CSV snapshot. One without the sheet's columns is refused.

POSTs take JSON only, and `plan.json` is replaced by a rename, so a failed write can't cut it short.

## Not done

- It doesn't read or write Google Sheets or Drive: linking is by hand.
- It doesn't make images. They're projects in `/images`, or captures.
