# Content Queue

**Status:** Implemented (2026-12-08) in `src/tools/content-queue/`. The route is `/content-queue`, dev server only,
and the nav calls it Content Queue.

## What it's for

Social Posts says where each ghostwritten post's image stands. This page shows the same posts as they'll look once
they're out: each one as a post in LinkedIn's light feed, with the author's photo, name and headline, the text cut at
three lines with "…more", the image and the action bar. Nobody has reacted yet, so there's no counts row.

## Using it

- **The order** is the order they go out:
  1. Coming up, the soonest first.
  2. No date yet, the newest week first.
  3. Past, the latest first.
- **Filters** in the sidebar: Author, Writer and Week, kept in the URL (`author`, `writer`, `week`).
- **Above each card,** outside the mockup:
  - the date, the sheet and row, and where the image stands;
  - a note when the card isn't what went or will go out;
  - links to the post in Social Posts and, once it's live, on LinkedIn.
- **"…more"** opens a post's full text, as in the feed.

## The image

`imageOf()` in `app/queue.ts`. A post with no image yet (To make, Blocked) or none at all is shown as text only, as it
would look if it went out today. A live post that went out with another image, or none, is shown as text only, and the
note says so. Otherwise it's the first of these:

1. The finished file in `output/social/` (`plan.file`).
2. Its project, rendered full size by the dev `/api/render` (the thumbnails are only 360 px).
3. The Drive file in the plan or in Asset, through `lh3.googleusercontent.com`, which loads with the browser's Google
   sign-in. If it doesn't load, the card drops it and says so.

## The authors

The mockups take each author's LinkedIn name, headline and photo from `output/social/authors.json` (gitignored, like
everything from the sheets), keyed by the Author cell as the sheets write it (a full name, or just a first name):

```json
{ "Ana": { "name": "…", "handle": "<handle>", "headline": "…", "photo": "authors/<handle>.jpg" } }
```

An author without a photo there gets their Team Photo cut-out, and one missing from the file gets the sheet's name with
no headline; the sidebar lists who's missing.

**To refresh it,** open each author's `linkedin.com/in/<handle>/` in Claude in Chrome, signed in to LinkedIn:

1. Read the name and headline from the top card.
2. Save the profile photo: fetch it as a blob in the page, then click a `download` link. Chrome allows one automatic
   download per tab, so use a fresh tab for each author.
3. Shrink the photos to 200 px into `output/social/authors/`.

The headlines were first read on 2026-12-08.
