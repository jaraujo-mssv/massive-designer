---
format: 1920x1080
duration: 93.2s
message: "Sharing idle bandwidth is a fair trade when you can see your side of it: four things to check, what runs through it, and a switch on Massive's side too"
arc: The neighbourhood → who pays → four checks → laptop and phone → back to the neighbourhood → the switch → end card
audience: people who use free apps; partners and press asking how Massive's consent works
mode: collaborative
---

## Frame 1 — Paid for somehow

- scene: A neighbourhood of 3D houses at night on the dot grid, seen from high up as the camera drifts round it; Ads, Tracking and Subscription float as cards over three houses, then one house's windows go dark: its connection is idle
- duration: 13.23s
- poster: 12.53s
- transition_in: cut
- status: animated
- voiceover: "Every free app is paid for somehow. Usually it's ads, tracking, or a subscription you forget to cancel. There's another way, and it starts with the connection you're not using."
- src: compositions/01-paid.html

The town is one CSS-3D world (`js/stage3d.js`, `js/town.js`), the same one frames 2, 3, 8 and 9 film, so the camera moves on across the cuts.

## Frame 2 — Bandwidth, not data

- scene: A data centre at the edge sends an arc toward the public web and it stops short; red arcs run through the houses to the same pages instead. The camera comes down to the dark house: a thin red line in and out of its roof. The page's value loop stands on the ground: USER "Uses a free app" → NETWORK "Uses idle bandwidth" → REWARD "App stays free"
- duration: 14.87s
- poster: 14.21s
- transition_in: cut
- status: animated
- voiceover: "Companies pay to read public web pages from home connections, because data centers often can't reach much of the web. So the app borrows a little of your idle bandwidth. Not your data. And the app stays free."
- src: compositions/02-bandwidth.html

## Frame 3 — Four things to check

- scene: Four empty checkbox tiles rise from the ground: Up front, Not pre-ticked, Reachable, Clean exit; the camera pushes into a lit window
- duration: 6.13s
- poster: 5.37s
- transition_in: cut
- status: animated
- voiceover: "It's a good trade, when you can see your side of it. Here are four things to check."
- src: compositions/03-checks.html

## Frame 4 — Up front

- scene: A laptop on a desk opens on a Windows desktop: Video Converter's installer, its own Terms of Service page with Massive's consent; the camera pushes in on the consent text
- duration: 8.03s
- poster: 2.87s
- transition_in: cut
- status: animated
- voiceover: "One. You're told up front, on its own screen, before anything runs. Not on page nine of a license agreement."
- src: compositions/04-up-front.html

Frames 4 to 7 are one desk world: the laptop (camera.js's rig) and an Android phone beside it.

## Frame 5 — Not pre-ticked

- scene: The installer's box is empty and Next is waiting; the camera swings to the phone on the desk, Outcast's "Before we start" with its box unticked and Accept dimmed; on "you tick" both boxes are ticked, and Next and Accept light up
- duration: 6.27s
- poster: 5.47s
- transition_in: cut
- status: animated
- voiceover: "Two. Nothing is pre-ticked. On a PC or a phone, you tick the box yourself."
- src: compositions/05-not-preticked.html

## Frame 6 — Reachable

- scene: The phone lifts off the desk to face the camera: Outcast's Settings, Network, "Pause contribution: Temporarily stop sharing bandwidth"; a tap turns it on
- duration: 4.53s
- poster: 3.41s
- transition_in: cut
- status: animated
- voiceover: "Three. A switch you can reach, in the app's own settings."
- src: compositions/06-reachable.html

## Frame 7 — Clean exit

- scene: Back on the laptop: Windows › Installed apps, "video converter", 1 app found; ⋯ → Uninstall, and the row goes: 0 apps found
- duration: 5.77s
- poster: 4.71s
- transition_in: cut
- status: animated
- voiceover: "Four. A clean exit. Uninstall the app, and the sharing goes with it."
- src: compositions/07-clean-exit.html

## Frame 8 — What runs through it

- scene: Back over the neighbourhood: arcs climb from the houses to four floating page cards, Prices and listings, Search results, Ads monitoring, Pages for AI; then four dim cards on the far side, Anything of yours, Malicious infrastructure, Money and accounts, Restricted content, whose arcs stop at a red bar
- duration: 14.07s
- poster: 6.99s
- transition_in: cut
- status: animated
- voiceover: "What runs through your connection is public: prices and listings, search results, ad monitoring, pages for AI. Never anything of yours. Not your home network, not banks or payments, nothing malicious."
- src: compositions/08-traffic.html

## Frame 9 — A switch on our side

- scene: The camera rises: every house's line runs into Massive's hub, one switch per partner app (unnamed); one switch flips off and that app's houses go dark
- duration: 8.37s
- poster: 7.73s
- transition_in: cut
- status: animated
- voiceover: "And there's a switch on our side, too. Every partner app goes through our SDK, and we can turn any of them off."
- src: compositions/09-our-switch.html

## Frame 10 — What consent looks like

- scene: The four checks tick in turn, then the end card: Massive's logo, "What consent looks like", joinmassive.com/consent and the four checks
- duration: 11.97s
- poster: 11.87s
- transition_in: cut
- status: animated
- voiceover: "Up front, not pre-ticked, reachable, and a clean exit. That's what consent looks like. Something not right? We want to hear it."
- src: compositions/10-end.html

It holds still 2.5 s after the last word: the last frame is the poster (`posterFromEnd`).
