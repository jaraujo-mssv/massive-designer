---
title: Adaware Web Companion
kind: page
status: draft
---

Adaware Web Companion's screens, from `Screenshots/Web Companion/` (19 shots: 2026-11-27 07:10–07:15, and the uninstaller on 2026-11-30). It is a Windows desktop app, not a browser extension. Coordinates are on the 1280×800 screen.

## The product

- **What it is:** web protection, an email breach scanner and a website safety scanner.
- **No paywall:** there are no prices, plans, trial or "Upgrade" anywhere. The only gate is **Web Protection**, which is off by default. Turning it on asks to install a "component".
- **Windows:** the app is 1008×728 at x 136–1143, y 12–739, square corners, with a white title bar "Web Companion" and no maximise button. The installer is 758×544 at x 261–1018, y 104–647, with a grey title bar "Adaware Web Companion" and "EN ⌄".
- **Sidebar** (166 px):
  - Logo, then Dashboard · Email Breach Scanner · Website Safety Scanner · My Protection · Settings · Feedback · About.
  - At the bottom: "What's New" and "Need Help", with orange circled icons.

## Screens

- **Installer**
  - **071044:** "Welcome to Installation Wizard" / "Adaware Web Companion protects you from malicious websites and dangerous URLs. Get a safer, cleaner and faster web experience." / **START INSTALL** (`#00aeef`). Legal line: "By installing or using this product, you are agree to its EULA & Privacy Policy."
  - **071051:** "Installing...", with a bar at 24% and "Installing...24%".
  - **071056:** "Installation Complete" / "Web Companion has been successfully installed." / "If you need help with Web Companion, please read our help guide ." / **FINISH**.
- **071107: Windows toast.** "Startup App Notification" / "WebCompanion is now configured to run when you log in." / "To change this later, go to Settings, Apps, Startup."
- **071124 (= 071204): Dashboard, protection off.**
  - Status card: "Your Web Protection Status: **Disabled**" (red) / "Turn it on to stay fully protected against threats, breaches, and malicious websites.", with the toggle **off**.
  - "Your personal information may be at risk" / "Breached accounts can expose:" (Credit card numbers, Emails & Passwords, Phone Numbers) / **Protect your email now**.
  - "Is your navigation safe?" / "Malicious websites could:" (Track your identity, Steal your data, Infect your device) / **Scan website now**.
  - "Summary of checked and malicious sites" / "You can always enable automatic web protection monitoring to stay protected against malicious websites. It's simple and effective." / **ENABLE MONITORING**.
- **071141: the gate dialog** (420×154, a 40% overlay, purple ? icon): "In order to use Web Protection feature you need to install Web Protection component", with **No** and **Yes**. The user clicks No.
- **071218 / 071319: Email Breach Scanner.**
  - "Have your passwords been stolen in a data breach?" / "Try our free data breach scan today…" / "Free data breach scan" with "Enter Email" and an orange › button.
  - Stats: 302M, 95, 9%.
  - Result: "330" / "You're compromised!", with the table Breached Websites / Breach Date / Compromised Data / High Risk (Adobe, Pokémon Creed…).
  - The scanned address is example@gmail.com.
- **071224 / 071349: Website Safety Scanner.** "Is this website safe to visit?" / "Paste your URL here". Result: "This website is safe!" / "google.com has been checked and shows no signs of malware, phishing or other threats."
- **071235 (= 071405): My Protection with the same gate dialog.** "Stats we have been monitoring for you", two indigo cards ("0 Sites Monitored", "0 Malicious Sites Found"), and a "Site Monitoring" toggle, off. The second time, the user clicks Yes.
- **071245: Settings.** See below.
- **071252: Feedback.** "We would love to hear your feedback", with Name, Email, Comments and **SEND**.
- **071414: installer window again.** "Installing Web Protection...32%".
- **071420: Dashboard, protection on.** "Your Web Protection Status: **Enabled**" (green) with the toggle **on** (orange). The summary card now reads "Applications / Websites".
- **071509: empty desktop.** Skip it.
- **11-30 070451: the uninstaller** (758×544, the installer's window: grey title bar "Adaware Web Companion", "EN ⌄", – and ×, and the faint wave lines).
  - An orange sad face, then "We are sorry to see you go..." (bold).
  - "We've been taking care of your PC till date without you been knowing at all. However, sadly, but now you're on your own" (sic).
  - **Cancel and stay protected** (solid blue `#1399fc`) and **Continue Uninstalling** (a blue text link).

## Where Massive fits

After an update or on uninstall, never in a payment path (see Direction in the brief).

- **After an update:** the gate dialog is the closest native pattern. It's white, about 420 px wide, with a purple ? icon and No / Yes buttons. It already says what the note's prompt says: "In order to use Web Protection feature you need to install Web Protection component".
  - The flow in that style: "Your app was just updated, complete setup to enhance your protection" → Massive's consent → the real follow-up, "Installing Web Protection..." → Dashboard **Enabled**.
- **On uninstall:** "We are sorry to see you go..." (11-30 070451). Not used: `web-companion-file-scanning` uses the update path only.
- **Stay out of:** nothing; Web Companion has no paywall.
- **The off switch:** Settings (071245) has no Web Protection row, so add one, such as "Web Protection · Free with Massive". It fits after "Show Notifications" or at the end. The current rows:
  - Language: a dropdown, "English".
  - "Dark Mode / Switch the app to a dark color theme": OFF.
  - "Show Notifications / Get notified of new features, safety status, or threats": ON.
  - "Automatically Launch at Startup / Ensure you are protected from online threats as soon as you start your PC": ON.
  - "Close button should minimize the Web Companion window": ON.
- **Other switches:** the Dashboard status toggle and My Protection's "Site Monitoring" toggle could also go off on the same click.

## Look

- **Theme:** light (Dark Mode exists but is off). Window and sidebar are white, the content is `#f5f6fa`, and cards are white with about a 5 px radius and no shadow.
- **Accent orange** `#ff6f00`: the active nav bar, toggles that are on, arrow buttons and stat numbers. The active nav item is `#fd6f24` on `#fcf7f3`.
- **Buttons:** blue `#1399fc`, about 3 px radius and 32 px tall. Some labels are uppercase (ENABLE MONITORING, NEW SCAN, SEND).
- **Installer:** blue `#00aeef`.
- **Dialogs:** purple `#4e4eff` (Yes filled, No outlined, the ? icon).
- **Status colours:** red `#eb171a`, green `#0fbf00`.
- **Text:** headings `#282e4c`, secondary `#555e89`.
- **Toggles:** about 29×18. Off is a white track with a `#c7ccd4` border and a purple knob on the left. On is an orange track with a white knob on the right.
- **Settings rows:** a bold title (15 px, `#282e4c`), a grey description (14 px, `#555e89`), about 69 px apart, with `#e4e7ec` dividers.
- **Logo:** an orange-to-yellow gradient "W" of chevrons. Beside it, "Adaware" in `#333` bold over "Web Companion" in orange.
- **Type:** Roboto in the app, Open Sans in the installer.

## Shared with Adaware Privacy

Same company and the same skeleton: sidebar app, installer layout with the faint wave lines, the Email Breach Scanner page and stats, Settings toggle rows. Build the two on one kit with different accents. Privacy uses blue `#1399fc` with green toggles; Web Companion uses orange `#ff6f00` with purple dialogs.

## Product typos (if copying text)

- "you are agree to its"
- "WebCompanion" (no space, in the toast)
- "help guide ." (space before the full stop)
