# Images for people's posts: capture, build or generate

For the images that go with a person's own LinkedIn post (the ghostwriting queues in Social Posts,
`/social-media-post`). Go down the list and stop at the first yes.

| # | Question | Then |
|---|---|---|
| 1 | Does the post need no image? The sheet's Asset says `none`, or Media says "Text post", or it's already live on LinkedIn (Posted in the tool). (Status is ignored.) | **Skip** it |
| 2 | Is it already made? Look in the author's Drive folder and in `/images`. | **Reuse** it |
| 3 | Does the real thing exist? A news post shows the source's own headline; a personal story, the author's own photo; a document or product, itself. | **Capture** it: crop and clean only |
| 4 | Is the information the point? Numbers, charts, comparisons, steps, chats, app windows, diagrams, exact wording. | **Build** it in HTML |
| 5 | Is it a metaphor, an object or a joke, with no real photo? | **Generate** it: a photo for objects and places, a single-panel cartoon for a punchline |
| 6 | Is it a scene that has to carry exact text or an interface? | **Hybrid**: generate the scene empty, set the text in HTML |

**Never generate evidence.** No generated photo of something that happened to someone, no made-up headline, no
invented screenshot of a run, a chat or a dashboard. If the real one is missing, the post is blocked: say what's
needed and from whom.

## Rules for every one

- **Which brief wins:** the reviewer's comment, then the current draft, then the Media note (often written for an
  older draft).
- **Figures:** each one is in the post or its source. Open the source. If it can't be read, draw only what the draft
  states, and say so in `meta.json` `source`. Keep hedges ("about", "my own estimates") and draw a range as a range.
- **People:** generic ones only, unless that person's likeness was asked for.
- **Brands:** no logos or brands in generated images. In built ones, the Massive logo is a `logo` toggle: off when the
  note says no logos.
- **Red posts:** no security detail, no client clue. Keep the project local (statuses are ignored, so there's no
  "cleared" to wait for): a push publishes every project in `/images`.
- **Size:** never taller than square, since LinkedIn crops taller images in the feed (seen 2026-12-08). Square
  (1080×1080) for photos, cartoons and built graphics; landscape is fine, and captures usually are.

## How each is made

- **Capture:** at 2×, the headline with its byline and date. Take out only menus, share buttons and ads, never words.
  No project: the file goes straight to the author's folder. A site that refuses automated reading is opened in
  someone's browser or asked for; don't work around it.
- **Build:** a project in the light register (`#canvas.soft-orange`) or the dark one, one accent. Copy is quoted from
  the post. Details of a real ticket, chat or incident are grey bars or static, never invented text.
- **Generate:** `gpt-image` through ElevenLabs, two takes, aspect ratio set on the node: 1:1 for a photo, 4:3 for a
  cartoon's drawing, which sits above its caption (about $0.07 to $0.11 a take at 2K; ask before spending). Keep
  `assets/prompt.txt`, and offer the takes as the image field's options. Proofread any words in it, and allow at most
  about three short lines. Look for protected marks: a red cross becomes green.
- **Cartoon:** start from `content-agent-billing-cartoon` (square): the drawing has no text, and the caption is the
  post's own line in Libre Caslon italic.
- **Hybrid:** ask for an empty screen, sign or wall, then place the text on it (`content-factory-reset-phone`,
  `content-bar-table-bubbles`).

## Delivering

`output/social/<author>/<sheet letter><row>-<slug>.jpg` (gitignored), and its entry in `output/social/plan.json`
(`file`, `project`, `note`). Social Posts then lists it as Ready to upload. See `docs/plans/social-media-post.md`.
