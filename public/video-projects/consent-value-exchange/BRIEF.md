---
workflow: general-video
flow: explainer
storyboard: yes
message: "Sharing idle bandwidth is a fair trade when you can see your side of it: four things to check, what runs through it, and a switch on Massive's side too"
destination: massive-explainer
aspect: 1920x1080
language: en
audience: people who use free apps, and the partners and press who ask how Massive's consent works
length: 80-90s
voice: Mark (ElevenLabs, eleven_v3, via npm run video:voice)
---

## Intent

An explainer of https://www.joinmassive.com/consent ("Consent and the Value Exchange"), in the style of the three
3D-camera videos (onelaunch-file-scanning-3d, pc-cleaner-free-users-3d, web-companion-file-scanning-3d), with more 3D
scenes: a neighbourhood of 3D houses for the network and the traffic, and a 3D Android phone for mobile consent beside
the laptop. Narrated, with word-by-word subtitles, ending on Massive's logo and joinmassive.com/consent.

## Decisions (2026-11-30)

- A new script covering the whole page, including the two sections `what-does-consent-look-like` skips: what runs
  through the network and what never does, and Massive's own switch on partner apps.
- A new voice take (Mark), recorded only after the cut is approved with estimated timings (dry run first).
- The phone shows Outcast Weather, the Android partner app the page lists, with the shipping app's consent screen and
  Settings (outcast-weather-android: `activity_consent.xml`, `fragment_settings.xml`, `strings.xml`), not the older
  `outcast.html` prototype. No usage numbers on its screens.
- The PC is the page's own mockup: "Video Converter 1.0.4" with the installer's consent page (as in
  what-does-consent-look-like), then Windows › Installed apps.
- The partner switch shows unnamed apps: no real partner should look suspended, and the page's counts (3 apps,
  0 suspended) date quickly.
- Everything is CSS 3D (`js/stage3d.js`), one system with the laptop camera; no WebGL.

## Source

- https://www.joinmassive.com/consent: every claim, label and list.
- `/Users/jochi/Code/Massive/outcast-weather-android/`: Outcast's copy, colours, layouts and icon.
- `public/video-projects/what-does-consent-look-like/`: the Video Converter installer and its consent text.
- `public/video-projects/pc-cleaner-free-users-3d/`: the engine (timing, captions, desktop, laptop camera).
