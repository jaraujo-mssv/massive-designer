---
title: Avanquest × Massive product videos
kind: brief
status: draft
date: 2026-11-30
owner: José
goal: Show Avanquest how its free users can opt into Massive after an update or on the way out, and switch it off with one click.
---

## Abstract

Videos like "Free file scanning in OneLaunch" (`public/video-projects/onelaunch-file-scanning`) for Avanquest's products. Each is an animated Windows 11 screen recording of the product's real UI, redrawn in HTML from screenshots. Massive's consent reaches the people who use the free version and won't pay. It comes after an app update ("complete setup") or when they go to uninstall (a recapture screen), never in a payment flow. One switch in the product's settings turns Massive off. A product × Massive end card closes it.

Five products were scoped first. The second note (below) narrowed it to two videos, both built, narrated and rendered on 2026-11-30 (see The videos): **PC Cleaner**, showing both ways in, and **Web Companion**, with a new File Reputation Scanner. Soda PDF, Adaware Privacy and Driver Updater are on hold. This folder holds the context: this brief, and one page per product with its screens, word for word.

## Direction

The first note, 2026-11-30:

> The most obvious path is an app upgrade.
> "Your app was just updated, complete setup to enhance your protection" … → Consent screen.
>
> However they have recapture screens when someone tries to uninstall. That's interesting as well.
> All of their upgrade flows lead to a website for payment, we can't get in the way of that.
> However I bet they have a LOT of people who refuse to pay, but still have this installed. I think that's the biggest win.
>
> Recapture on uninstall is a good one to try

What it means for the videos:

- **Who it's for:** people on the free version who won't pay but keep the app installed. They're the biggest win.
- **Two ways in:**
  1. **After an app update.** A prompt such as "Your app was just updated, complete setup to enhance your protection", then Massive's consent.
  2. **On uninstall.** The product's recapture screen, with Massive's consent as the reason to stay. The note marks this one as worth trying.
- **Never in a payment path.** Every upgrade (Activate now, Unlock Privacy+, Register now) goes to a web store, and Massive's offer stays out of those flows. The product pages list the paywalls so we know what to avoid, not as places for the consent.
- **Uninstall screens:** captured on 2026-11-30 for PC Cleaner ("Are You sure you want to Uninstall?" with Cancel / Remove, then a feedback survey) and Web Companion ("We are sorry to see you go..." with "Cancel and stay protected" / "Continue Uninstalling"). Adaware Privacy's uninstall was captured only as Windows' compatibility dialog and "Uninstallation complete". No product shows an update prompt, so those are designed in each product's style.

The second note, 2026-11-30:

> We are going to use PC Cleaner and WebCompanion
>
> 1# - PC Cleaner
>
> Shows 2 flows
>
> A- Auto update (for non-paying users)
> - Show an update screen "We just updated your app, complete your setup"
> - Check the new features you want + enable Massive for bandwidth sharing
>
> B- Recapture
>
> - Users tries to uninstall
> - The unistaller now goes: Keep your computer running smoothly (you are gonna miss this if you install) show what optimizations can be done, + new features that can be enabled.
> - Button: Keep / Uninstall
> - Massive uses a portion of bandwidth
>
> 2# - WebCompanion
> - A new feature File Reputation Scanner + use Massive SDK to unlock it

Answers given the same day, when asked:

- **PC Cleaner is one video** showing both flows.
- **Its features aren't new:** the screens remind people of PC Cleaner's current free features.
- **Consent on PC Cleaner:** Massive's consent text word for word above two same-size buttons, Decline / Accept on the update screen and Uninstall / Keep on the uninstaller ("Pressing Keep indicates…").
- **Declining or turning Massive off takes nothing away:** the free features stay. Massive only helps keep PC Cleaner free.
- **Web Companion** meets the File Reputation Scanner right after an update, in its own dialog. Turning Massive off turns the scanner off with it, as in OneLaunch.

## Avanquest's brands

- Avanquest is the parent company. The five products carry three brands:
  - **Soda PDF.**
  - **Adaware:** Adaware Privacy and Adaware Web Companion, "published by Adaware Software LLC". Adaware's sign-in page reads "Adaware BY Avanquest", and Privacy's About page says its sister apps are "developed by Avanquest".
  - **PC HelpSoft:** PC Cleaner and Driver Updater ("PC HelpSoft Driver Updater"). Neither app shows Avanquest's name.
- The products sell each other. Adaware Privacy's About page advertises PC Cleaner and the driver updater, PC Cleaner advertises Driver Updater, and Driver Updater advertises PC Cleaner.

## Source material

The screenshots are in `/Users/jochi/Desktop/Avanquest/Screenshots/<Product>/`, outside the repo, as OneLaunch's are in `~/Code/Clearware/OneLaunch/`. They are 1280×800 captures of a Windows 11 virtual machine (QEMU), with the light taskbar and the default blue bloom wallpaper, taken 2026-11-24 to 11-27.

| Folder | Shots | Taken | Notes |
|---|---|---|---|
| SodaPDF | 12 | 11-24 09:53–09:59 | |
| Adaware | 34 | 11-24 10:08–10:17, 11-25 06:27–07:10 | All Adaware Privacy. Two are Soda PDF (11-25 062757, 062910) and one is superadblocktest.com. |
| Web Companion | 19 | 11-27 07:10–07:15, 11-30 07:04 | 11-30 070451: the uninstaller's "We are sorry to see you go..." |
| PC Cleaner | 24 | 11-27 05:57–06:09, 11-30 06:11–06:12 | 11-30 061152 and 061234: the uninstaller's confirmation and feedback survey |
| Driver Updater | 39 | 11-27 07:01–07:05 | 22 are byte-identical copies of PC Cleaner's. Its own 17 are the `07xxxx` files. |

- **No screen mentions Massive, consent, proxies or bandwidth.** As in OneLaunch, the Massive parts are ours to add.
- **Personal data:** Adaware 11-25 063748 (payment) and 065204 (breach results) show the tester's real email address, and Soda PDF's error shows the Windows user "tester". Never copy them: use placeholders.
- **Virtual-machine traces to replace when redrawing:** "QEMU", "Standard PC (Q35 + ICH9, 2009)", the "Activate Windows" watermark (Soda PDF, Adaware day 1), and the products' own typos (listed per product).

Per product: [soda-pdf.md](soda-pdf.md), [adaware-privacy.md](adaware-privacy.md), [web-companion.md](web-companion.md), [pc-cleaner.md](pc-cleaner.md), [driver-updater.md](driver-updater.md).

## The template: onelaunch-file-scanning

What each video takes from it:

- **Format:** 1920×1080, about 45–50 s, seven frames: open the app → the offer → Massive's consent → unlocked → Settings → off → end card. See its `BRIEF.md`, `SCRIPT.md` and `STORYBOARD.md`. Here the offer frame becomes the update prompt or the uninstall recapture screen.
- **Style** (`frame.md`): a full-screen Windows 11 screen recording in the sparktray-campaign style:
  - wallpaper, and a taskbar with tray and clock;
  - a cursor that clicks on its word;
  - word-by-word subtitles above the taskbar (Inter 700 46 px, black outline, the word being said in `#ff8163`).
  - The camera never moves, and scenes cut on voice lines.
  - The product's UI is drawn from its screenshots, in its own fonts and colours, at 1.5× its 1280×800 screen space.
- **Consent copy**, word for word from the OneLaunch dialog (`js/onelaunch-ui.js`): "To enable this free [feature], please let Massive use a small amount of your device's free resources and IP address to download public web data. Your participation is optional, and you may opt out anytime. Pressing Accept indicates that you agree to Massive's license and privacy policy. You can opt out at any time after opting in."
  - Links: Massive FAQ · Massive License · Massive Privacy Policy.
  - Accept and Decline are the same size, and nothing is pre-ticked.
- **Settings row:** "[Feature] · Free with Massive" / "Free because Massive uses a small amount of this PC's free resources and IP address to download public web data. Turning this off stops Massive, and [feature] with it."
- **Toasts** appear bottom right, above the taskbar:
  - On: "[Feature] is on".
  - Off: "Massive has stopped on this PC, and [feature] is off. You can turn it on again in Settings."
- **Voice:**
  - Mark (ElevenLabs `v3p1kjzUvro6S76qmYmH`, `eleven_v3`, stability 0.55, similarity 0.75, style 0, seed 20260806), calm and unhurried.
  - Subtitles come first and the voice comes later. A take costs credits: dry-run it and get approval first.
- **Timing:** one source, `node timing.build.mjs`. It estimates from SCRIPT.md, or reads voice.json once a take exists. Clicks are pinned to narration words in `js/*-story.js`. Scenes never read `data-start`/`data-duration` from the DOM, because the /video player strips them.
- **Also:** music is `calm-lo-fi.mp3` at 0.07 with 1.5 s fades. `posterFromEnd: true`, and no fade at the end.
- **Rules:**
  - Every claim comes from the product or the consent text.
  - No revenue figures.
  - No em-dashes.
  - No mono, since there's no code in these videos.
- **Also made for OneLaunch:**
  - a 3D-laptop copy, `onelaunch-file-scanning-3d`;
  - a step-by-step deck, `scripts/deck/onelaunch-file-scanning-demo.html`, with stills rendered from the video without subtitles.

## The five products at a glance

Scoped before the second note; three are on hold. For each product: the native pattern the update prompt can be styled on, what we have of its uninstall, where the off switch goes, and the payment path to stay out of.

| Video | After an update: style the prompt on | On uninstall | The off switch | Stay out of (goes to payment) |
|---|---|---|---|---|
| Soda PDF | The "Additional Action Required" toast (bottom right, black button) | Not captured | Not captured: an invented Preferences dialog from the ribbon ⚙ | Activate now, "You must activate to use this feature!", the FREE/PRO table |
| Adaware Privacy | The "Installing Service / Please wait" modal and the installer's progress screens | Only "Uninstallation complete" was captured, with no recapture screen | Settings: a new toggle row (green) | Unlock Privacy+, the VPN's Privacy Plus modal, the breach scanner's Upgrade Now (store.adaware.com) |
| Web Companion | The "install Web Protection component" No/Yes dialog, then "Installing Web Protection..." | Not captured | Settings: a new toggle row (orange) | Nothing: Web Companion has no paywall |
| PC Cleaner | The tray toast "PC Cleaner System Monitor / Is now active in your system tray" | Not captured; the "OPTIONAL OFFER" shown on close is the nearest exit pattern | Automatic Scan and System Monitoring: a new checkbox | Register now, Fix now, Register to clean all, the Pro Feature badges |
| Driver Updater | PC HelpSoft's tray toast (from PC Cleaner) and the "OPTIONAL OFFER" layout | Not captured | General Settings: a checkbox under "Launch app at startup" | The Free Trial modal's Register Now, the License key dialog, the Pro upsell (store.pchelpsoft.com) |

Pieces worth building once and sharing:

- **Adaware Privacy and Web Companion** share one layout in different accents: a sidebar app, the same installer, the Email Breach Scanner page, and Settings toggle rows.
- **PC Cleaner and Driver Updater** share PC HelpSoft's chrome, Roboto, the General Settings checkbox style, and the "OPTIONAL OFFER" dialog (Decline / Accept, "Offer recommended by PlayaNext", a legal line). That dialog is the products' own pattern for a third-party consent, and Massive's dialog can follow it.
- **From onelaunch-file-scanning:** the desktop, taskbar, cursor, subtitles, consent kit (`js/consent-kit.js`, `js/pc-desktop.js`) and timing script.

## The videos

Built 2026-11-30 as video projects in `public/video-projects/<id>/`, in OneLaunch's flat style, narrated by Mark and rendered to `output/video/<id>.mp4`. Each also has a 3D copy, `<id>-3d`, filmed on a laptop with camera moves, as `onelaunch-file-scanning-3d` is: the same take and the same clicks, with its own `js/camera.js` and subtitles on a dark pill. Each has `STORYBOARD.md`, `SCRIPT.md`, `BRIEF.md`, `voice.json`, a `timing.build.mjs` and the UI in `js/*-ui.js` and `js/*-story.js`.

| Video project | Title | Length | Way in | What Accept gives |
|---|---|---|---|---|
| `pc-cleaner-free-users` | Help keep PC Cleaner free | 67 s, ten frames | (A) after an auto-update, then (B) on uninstall | Nothing new: the screens remind people of PC Cleaner's free settings (scheduled scans, scan at startup, system monitor messages), and Massive helps keep it free |
| `web-companion-file-scanning` | Free file scanning in Web Companion | 48 s, seven frames | After an update | A new File Reputation Scanner |

The 3D copies are `pc-cleaner-free-users-3d` and `web-companion-file-scanning-3d`.

Step-by-step decks, after the OneLaunch deck as the user simplified it (`OneLaunch x Massive.pptx`): `scripts/deck/pc-cleaner-free-users-demo.html` (seven steps: four after an update, two on uninstall, one to turn it off) and `scripts/deck/web-companion-file-scanning-demo.html` (six steps). Stills come from the flat videos without subtitles, in `scripts/deck/_assets/<slug>/`. `npm run deck <slug>` and `npm run deck:pptx <slug>`.

- **PC Cleaner:**
  - **(A) After an auto-update:** the tray toast says PC Cleaner was updated, and the update screen says "We just updated PC Cleaner / Complete your setup". The free settings are unticked boxes above the consent, with Decline / Accept.
  - **(B) On uninstall:** Windows Settings › Installed apps › Uninstall opens the new uninstaller screen, "Keep your computer running smoothly". It shows the last scan's 2.3 GB and 118 items (PC Cleaner's own figures), the free features, the consent and Uninstall / Keep.
  - **The off switch:** a new box, "Help keep PC Cleaner free with Massive", in Toolbox › Automatic Scan and System Monitoring.
- **Web Companion:** its own dialog (purple, the gate dialog's style) introduces the scanner, then shows Massive's consent. The installer runs "Installing File Reputation Scanner...", and the Dashboard gains "Your File Reputation Scanner: Enabled". Settings has a new row, "File Reputation Scanner · Free with Massive".
- **Narration (feedback, 2026-11-30):**
  - Web Companion opens "…with a new free feature you unlock by giving consent." It used to say "…that could pay for itself."
  - Both videos say "Nothing from Massive is installed or runs without consent." right after the consent line.
- **Layout and toasts (feedback, 2026-11-30):**
  - Windows are centred on the desktop, and toasts sit bottom right above the taskbar; the subtitles may pass over both.
  - No toast mentions Massive. PC Cleaner's toasts:
    - after Accept: "Your free features are on";
    - after Keep: none;
    - after Save: "Network sharing is off / Enabling this keeps PC Cleaner free.", with an Enable button.
- **Never in a payment path:** no Fix now, Register, Trial vs Full screen, orange "20+ tools" screen or [Pro Feature] tool. Web Companion has no paywall.

## Open questions

Answered 2026-11-30: 3D versions, made as copies after OneLaunch's; step-by-step decks; the audience is the Avanquest team, as a partner pitch; the scope is PC Cleaner and Web Companion; the flows and what Accept gives are as above; the real uninstall screens were captured; the style is flat, with the end card reading "[Product] × Massive"; the desktop is OneLaunch's dark bloom.

Still open:

1. **PC Cleaner's free features:** the three settings shown are from Automatic Scan and System Monitoring. Swap any that Avanquest would rather show.
2. **Avanquest's own consent mockup:** if there is one, the consent copy and dialogs should follow it.
3. **Soda PDF, Adaware Privacy, Driver Updater:** on hold; their product pages stay here.
