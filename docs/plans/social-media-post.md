# Social Posts

**Status:** Implemented (2026-12-03) in `src/tools/social-media-post/`. The route is `/social-media-post`, dev server only, and the nav calls it Social Posts.

## What it's for

The ghostwriters keep their LinkedIn posts in Google Sheets, one per writer, and each post's Asset cell (column K) should hold a Drive link to its image. This page lists every post in the sheets and shows where each image stands, so nothing is missed before its date.

It doesn't track the posts themselves: the sheet's Status, Clears it and Live link are ignored (decided 2026-12-07). The only question is whether a post has its image, and if not, making it. A post found live on the author's LinkedIn is done, and the plan links it, with whether it went out with our image (see LinkedIn below).

How to decide what an image should be is in `.claude/skills/massive-image/post-images.md`.

## Using it

1. **Counts** on top: To make, Blocked, Ready to upload, Ready to link, Linked, Posted, No image. Click one to filter by it.
2. **Filters** in the sidebar: search, author, writer, week, tier, method, and On LinkedIn (Our image, Another image, Text only, Not found). They stay in the URL.
3. **The list** goes by date, the furthest first and the oldest at the bottom: posts without a date on top (newest week first), then the dated ones, split at today. Each row has a big thumbnail of the image, or says there's none yet.
4. **A post's panel** has the draft, the notes, the sources and the image with its download. After uploading the image to Drive, paste its link there and save. Then **Copy link** and **Open cell K…** take it to the sheet.
5. **Refreshing a sheet:** ask Claude to sync it, or drop the sheet's CSV (File → Download → CSV) on the page. The writer is recognised from the rows.

**Flags:** scheduled within 3 days and not linked; draft changed since the image was made; a snapshot older than a day; a plan entry whose row is gone.

## Where an image stands

Worked out, never set by hand (`imageState` in `app/state.ts`), in this order:

| State | When |
|---|---|
| Posted | The plan has the post's LinkedIn link: nothing left to do, whatever went out with it |
| Linked | Asset has a link |
| No image | Asset says `none`, the post is a text post, or the plan's method is `none` |
| Ready to link | A Drive link is saved in the plan |
| Ready to upload | The plan's file exists |
| Blocked | The plan has a blocker |
| To make | Anything else |

## The data

The sheets are private, and so is everything from them: it all lives in the gitignored `output/social/`, and no post text, names or links are in `src/`.

- `config.json`: each writer's id, name, sheet id and tab.
- `sheets/<writer>.csv`: the latest snapshot. Its file date is when it was taken.
- `plan.json`: our layer over a post (method, concept, project, file, Drive link, blocker, note, and a hash of the draft the image was made from). Its keys name the post, `writer/week/author/post` (`key.ts`), so entries follow rows that move. The writer is the sheet's, since a cell can be wrong.
- `authors.json` and `authors/<handle>.jpg`: each author's name, headline and photo on LinkedIn, by the Author cell as the
  sheets write it, for the Content Queue (`docs/plans/content-queue.md`).
- `<author>/<sheet letter><row>-<slug>.jpg`: the finished images. `in/`: photos people send.
- `linkedin/`: each LinkedIn check's matches and collected posts, by date, and its scripts (`collector.js` for the
  page, `hash-local.mjs` for our images, `match.py`).

## The API

`dev-api.ts` is a Vite plugin with `configureServer` only, so no build has it.

- `GET /api/social-posts`: the sheets, the plan, and which of its files exist.
- `GET /api/social-posts/file?path=&w=&download=`: an image, confined to `output/social/`.
- `POST /api/social-posts/plan`: a post's Drive link or blocker, or the accepted draft. A link must be a Drive link.
- `POST /api/social-posts/sheet`: a CSV snapshot. One without the sheet's columns is refused.

POSTs take JSON only, and `plan.json` is replaced by a rename, so a failed write can't cut it short.

## LinkedIn

`plan.linkedin` is a post found live on its author's LinkedIn: its link, what went out with it (`ours`, `other` or
`none`), a note on what differs (a crop, a rewritten opening, whose image it was), and the day it was checked. Rows show
it as a pill beside Posted, and the panel links the post.

It's checked by hand, in Claude in Chrome, signed in to LinkedIn:

1. **Collect.** On each author's `/in/<profile>/recent-activity/all/`, the last 40 days of their own posts (reposts left
   out): the opening, each image's fingerprint, and the post's link from its menu's Copy link to post (read from the
   toast, with the clipboard writes blocked, so nothing lands on the user's clipboard).
2. **Match by text.** Each post against its author's drafts. Authors rewrite openings, so a weak match is read in full
   before it counts.
3. **Match the image.** A difference hash (64 bits: the image stretched to 72×64, 8×8 blocks of luma, left brighter than
   right) of the LinkedIn image, against the same hash of every image we know: our renders, and the Drive files in Asset
   or the plan (hashed in the browser from `lh3.googleusercontent.com/d/<id>`). Up to about 8 bits apart is the same
   image; past that, or at another aspect ratio, compare them by eye, since a crop moves the hash.
4. **Write** `plan.linkedin` for each match, and keep the list in `linkedin/matches-<date>.json`.

The first check, on 2026-12-07, found 29 of the sheets' posts live: 18 with our image, 6 with another, 5 text only.

## Not done

- It doesn't read or write Google Sheets or Drive: linking is by hand.
- It doesn't read LinkedIn: the check above is run by hand.
- It doesn't make images. They're projects in `/images`, or captures.
