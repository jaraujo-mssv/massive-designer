# Email Signature

**Status:** Implemented (2026-12-02) in `src/tools/mail-sign/`. The route is `/mail-sign`, and the nav calls it Email Signature.

## What it's for

It makes a Massive email signature for Gmail, in the light register: the ink wordmark on the left, a thin rule, then name, pronouns, title, phone, email, `joinmassive.com` and the person's links. You fill in a form, copy the preview, and paste it into Gmail. The steps are on the page.

## Using it

1. **Fields** (sidebar; kept in this browser, localStorage `mail-sign:fields`):
   - **You:** name (needed to copy), pronouns, job title.
   - **Contact:** email, phone. The phone is shown exactly as typed; its `tel:` link uses just the digits (and a leading `+`).
   - **Links:** LinkedIn, X, GitHub, a booking link.
     - LinkedIn and X take a handle (`@jose`, `in/jose`) or a link. **Left empty, they link Massive's pages**, from the joinmassive.com footer (`COMPANY_LINKS` in `signature.ts`).
     - GitHub and the booking link ("Book a meeting") are left out when empty.
   - A field that doesn't parse gets a hint under it and is left out of the signature.
2. **Preview:** the exact HTML in an iframe on white, so the app's CSS doesn't touch it. It's also what gets copied.
   - Gmail's signature box takes pasted rich text, not code, and what pastes best is the browser's own copy of a
     selection (an earlier `ClipboardItem` copy of the HTML pasted worse).
   - A click in the preview selects the whole signature, ready for ⌘C; a dragged selection is left alone. Its links
     don't open.
3. **Copy signature** is the main action, in the sidebar footer, under the preview and in the phone's bottom bar. It does what a person
   would: selects the preview and runs the browser's copy on it. The selection stays, so ⌘C still works if that
   copy is blocked.

## The HTML

- **Built for mail apps, not browsers:**
  - A two-cell table with inline styles only: no `<style>`, classes, SVG or web fonts.
  - Colours are solid hex (ink at 70%, 50% and 14% on white), since mail apps handle alpha badly.
- **Font:** `Outfit, 'Helvetica Neue', Helvetica, Arial, sans-serif`. Mail apps can't load web fonts, so recipients see Outfit only if they have it installed. Text is never drawn as an image.
- **The logo** is the one image: `public/email-signature/massive-logo.png`.
  - Made by `node scripts/mail-sign/logo.mjs` from `public/logo-positive.svg` with sharp, at 3× its 132 × 45 display size.
  - It sits on a white tile with rounded corners. On a white message the tile doesn't show; in a dark-mode mail app it keeps the ink wordmark readable.
  - Keep `LOGO` in `signature.ts` and `DISPLAY` in the script in step.
- **Where the logo is linked from:** always `SITE_URL` (`src/tools/images/params.ts`), the live Railway site,
  in the preview too, since the preview is what gets copied. A new logo shows in the preview only once it's
  deployed.
- **Everything typed is HTML-escaped.** Links must be `http(s)`; LinkedIn, X and GitHub links must be on those sites.

## Risk

Every pasted signature loads its logo from the Railway domain. If the site moves (for example to a joinmassive.com subdomain), keep the old domain serving `/email-signature/massive-logo.png`, or signatures already in use lose their logo. The text and links don't depend on it.

## Files

```
src/tools/mail-sign/app/
  App.tsx        form, preview, copy buttons, Gmail steps
  signature.ts   Fields, COMPANY_LINKS, checks, signatureHtml
  clipboard.ts   selectPreview, copyPreview (the browser's copy of the preview)
scripts/mail-sign/logo.mjs           makes the logo PNG
public/email-signature/massive-logo.png
```
