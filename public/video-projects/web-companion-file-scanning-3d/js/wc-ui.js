/*
 * Adaware Web Companion UI for the screen recording: the app window (Dashboard, Settings), the update dialog, Massive's
 * consent, the installer and the Windows toasts. Rebuilt from the Avanquest screenshots (Screenshots/Web Companion/,
 * 1280×800) in a 1422×800 screen space that .wc-space scales 1.35× to fill 1920×1080. Styles: wc.css. Copy:
 * content/avanquest/web-companion.md, and Massive's consent word for word.
 *
 * Every builder returns markup for the resting state; js/wc-story.js reveals parts with inline styles.
 */
(function (root) {
  'use strict';

  const SPACE = { w: 1422, h: 800, scale: 1.35 };

  // ── Small vector pieces ───────────────────────────────────────────────
  const X = (c = '#333', s = 13, w = 1.4) => `<svg width="${s}" height="${s}" viewBox="0 0 14 14"><path d="M2 2l10 10M12 2L2 12" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/></svg>`;
  const MIN = (c = '#333') => `<svg width="13" height="13" viewBox="0 0 14 14"><path d="M1.5 7h11" stroke="${c}" stroke-width="1.4"/></svg>`;
  const CHEV = (c = '#333', s = 11) => `<svg width="${s}" height="${s}" viewBox="0 0 12 12"><path d="M2.5 4.5L6 8l3.5-3.5" fill="none" stroke="${c}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const BANG = (c = '#f07a3a', s = 13) => `<svg width="${s}" height="${s}" viewBox="0 0 14 14"><circle cx="7" cy="7" r="6.2" fill="none" stroke="${c}" stroke-width="1.2"/><path d="M7 3.8v4" stroke="${c}" stroke-width="1.3" stroke-linecap="round"/><circle cx="7" cy="10" r=".8" fill="${c}"/></svg>`;
  const QM = (c = '#f07a3a', s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 18 18"><circle cx="9" cy="9" r="8" fill="none" stroke="${c}" stroke-width="1.3"/><path d="M6.8 7a2.2 2.2 0 1 1 3 2c-.6.3-.8.7-.8 1.3v.4" fill="none" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/><circle cx="9" cy="13.3" r=".9" fill="${c}"/></svg>`;
  const w = (cls = '') => `<span class="wc-w ${cls}"></span>`;
  const wordmark = () => `<div class="wc-wordmark">${w()}<p>Adaware<span>Web Companion</span></p></div>`;
  const toggle = (on, cls = '') => `<span class="wc-tg${on ? ' wc-tg-on' : ''} ${cls}"><i></i></span>`;

  // Sidebar icons (stroke, the screenshots' slate blue; Dashboard's squares fill orange when it's open).
  const NAV_ICON = {
    dash: '<rect x="2" y="2" width="5.5" height="7" rx="1"/><rect x="8.5" y="2" width="5.5" height="4" rx="1"/><rect x="2" y="10.5" width="5.5" height="3.5" rx="1"/><rect x="8.5" y="7.5" width="5.5" height="6.5" rx="1"/>',
    email: '<rect x="1.5" y="3" width="13" height="10" rx="1.2"/><path d="M2 4l6 5 6-5"/>',
    web: '<path d="M2 5V3a1 1 0 0 1 1-1h2M11 2h2a1 1 0 0 1 1 1v2M14 11v2a1 1 0 0 1-1 1h-2M5 14H3a1 1 0 0 1-1-1v-2"/>',
    prot: '<path d="M8 1.6l5.4 2v4.1c0 3.4-2.3 5.8-5.4 6.9C4.9 13.5 2.6 11.1 2.6 7.7V3.6z"/><path d="M5.6 8l1.7 1.7L10.5 6.5"/>',
    file: '<path d="M9.5 1.5H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V5z"/><path d="M9.5 1.5V5H13"/><path d="M8 7.2l2.6 1v1.6c0 1.6-1.1 2.7-2.6 3.2-1.5-.5-2.6-1.6-2.6-3.2V8.2z"/>',
    set: '<circle cx="8" cy="8" r="2.2"/><path d="M8 1.5v1.8M8 12.7v1.8M14.5 8h-1.8M3.3 8H1.5M12.6 3.4l-1.3 1.3M4.7 11.3l-1.3 1.3M12.6 12.6l-1.3-1.3M4.7 4.7L3.4 3.4"/>',
    feed: '<path d="M2 3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H6l-3 3v-3H3a1 1 0 0 1-1-1z"/>',
    about: '<circle cx="8" cy="8" r="6.4"/><path d="M8 7.2v4"/><circle cx="8" cy="4.9" r=".5"/>',
  };
  const NAV = [['dash', 'Dashboard'], ['email', 'Email Breach Scanner'], ['web', 'Website Safety Scanner'], ['prot', 'My Protection'],
    ['file', 'File Reputation Scanner'], ['set', 'Settings'], ['feed', 'Feedback'], ['about', 'About']];
  const navIco = (k) => `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">${NAV_ICON[k]}</svg>`;

  // Massive's consent, word for word (onelaunch-file-scanning); only the feature's name changes.
  const CONSENT = "To enable this free File Reputation Scanner, please let Massive use a small amount of your device's free resources and IP address to download public web data. Your participation is optional, and you may opt out anytime. Pressing Accept indicates that you agree to Massive's license and privacy policy. You can opt out at any time after opting in.";
  const LINKS = '<div class="wc-links"><span>Massive FAQ</span><span>Massive License</span><span>Massive Privacy Policy</span></div>';

  // ── The app window ────────────────────────────────────────────────────
  function dashboardHTML() {
    const risk = (t, items) => `<div class="wc-risk"><p class="wc-risk-t">${t}</p><ul>${items.map((x) => `<li>${BANG()}${x}</li>`).join('')}</ul></div>`;
    return `<div class="wc-pg-dash">
  <p class="wc-h">Dashboard</p>
  <div class="wc-card wc-status"><div><p class="wc-status-t">Your Web Protection Status: <b class="wc-off">Disabled</b></p><p class="wc-status-s">Turn it on to stay fully protected against threats, breaches, and malicious websites.</p></div>${toggle(false)}</div>
  <div class="wc-two">
    <div class="wc-card"><p class="wc-two-t">Your personal information may be at risk</p>${risk('Breached accounts can expose:', ['Credit card numbers', 'Emails &amp; Passwords', 'Phone Numbers'])}<div class="wc-btn-blue">Protect your email now</div></div>
    <div class="wc-card"><p class="wc-two-t">Is your navigation safe?</p>${risk('Malicious websites could:', ['Track your identity', 'Steal your data', 'Infect your device'])}<div class="wc-btn-blue">Scan website now</div></div>
  </div>
  <div class="wc-card wc-scan-card"><svg width="30" height="30" viewBox="0 0 16 16" fill="none" stroke="#ff6f00" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">${NAV_ICON.file}</svg>
    <div><p class="wc-status-t">Your File Reputation Scanner: <b class="wc-on">Enabled</b><span class="wc-new">NEW</span></p><p class="wc-status-s">Files you download are checked before you open them. Free with Massive.</p></div>${toggle(true)}</div>
</div>`;
  }

  function settingsHTML() {
    const row = (t, s, on, extra = '') => `<div class="wc-row${extra}"><div><p class="wc-row-t">${t}</p>${s ? `<p class="wc-row-s">${s}</p>` : ''}</div>${toggle(on)}</div>`;
    return `<div class="wc-pg-settings">
  <p class="wc-h">Settings</p>
  <div class="wc-set">
    <p class="wc-lang-l">Language</p>
    <div class="wc-lang">English ${CHEV('#ff6f00')}</div>
    ${row('Dark Mode', 'Switch the app to a dark color theme', false)}
    ${row('Show Notifications', 'Get notified of new features, safety status, or threats', true)}
    <div class="wc-row wc-row-new"><div><p class="wc-row-t">File Reputation Scanner · Free with Massive<span class="wc-new">NEW</span></p>
      <p class="wc-row-s">Free because Massive uses a small amount of this PC's free resources and IP address to download public web data. Turning this off stops Massive, and the scanner with it.</p>${LINKS}</div>
      <span class="wc-tg-lg"><span class="wc-tg wc-tg-flip"><i></i></span></span></div>
    ${row('Automatically Launch at Startup', 'Ensure you are protected from online threats as soon as you start your PC', true)}
    ${row('Close button should minimize the Web Companion window', '', true)}
  </div>
</div>`;
  }

  function appHTML() {
    return `<div class="wc-app">
  <div class="wc-tb">Web Companion<i></i><span>${MIN()}</span><span>${X('#444', 13)}</span></div>
  <div class="wc-side">
    ${wordmark()}
    ${NAV.map(([k, label]) => `<div class="wc-nav wc-nav-${k}"><i class="wc-nav-bg"></i><span>${navIco(k)}${label}</span></div>`).join('')}
    <div class="wc-side-foot"><p>${BANG('#f07a3a', 18)}What's New</p><p>${QM()}Need Help</p></div>
  </div>
  <div class="wc-main">${dashboardHTML()}${settingsHTML()}</div>
</div>`;
  }

  // ── Dialogs (071141's style) ──────────────────────────────────────────
  function updateDialogHTML() {
    return `<div class="wc-dlg wc-dlg-upd">
  <div class="wc-dlg-row"><span class="wc-q">i</span><div>
    <p class="wc-dlg-t">Web Companion was just updated</p>
    <p class="wc-dlg-s">New: File Reputation Scanner checks files you download before you open them. Complete setup to turn it on.</p>
  </div></div>
  <div class="wc-dlg-btns"><span class="wc-dbtn wc-dbtn-alt">Later</span><span class="wc-dbtn wc-dbtn-go wc-complete">Complete setup</span></div>
</div>`;
  }

  function consentDialogHTML() {
    return `<div class="wc-dlg wc-dlg-con">
  <div class="wc-dlg-row"><span class="wc-q">?</span><div>
    <p class="wc-dlg-t">File Reputation Scanner is free with Massive</p>
  </div></div>
  <div class="wc-consent"><p>${CONSENT}</p>${LINKS}</div>
  <div class="wc-dlg-btns"><span class="wc-dbtn wc-dbtn-alt">Decline</span><span class="wc-dbtn wc-dbtn-go wc-accept">Accept</span></div>
</div>`;
  }

  // ── The installer (071414) ────────────────────────────────────────────
  const WAVES = '<svg class="wc-waves" viewBox="0 0 758 170" preserveAspectRatio="none" fill="none">' +
    '<path d="M0 60C120 10 260 0 390 50S640 100 758 40" stroke="#c9c4f3" stroke-width="1.6"/>' +
    '<path d="M0 72C140 70 250 100 380 80S600 12 758 36" stroke="#f6d3a8" stroke-width="1.6"/>' +
    '<path d="M0 120C180 70 300 60 420 74S650 120 758 100" stroke="#eeeaf8" stroke-width="1.4"/></svg>';
  function installerHTML() {
    return `<div class="wc-inst">
  <div class="wc-inst-tb">Adaware Web Companion<i></i><span>EN ${CHEV('#333', 10)}</span><span>${MIN()}</span><span>${X('#333', 13, 1.6)}</span></div>
  ${wordmark()}
  <p class="wc-inst-h">Installing File Reputation Scanner...</p>
  <div class="wc-bar"><i class="wc-bar-fill"></i></div>
  <p class="wc-inst-p">Installing File Reputation Scanner...<span class="wc-pct">0</span>%</p>
  ${WAVES}
</div>`;
  }

  // ── Windows toasts (071107) ───────────────────────────────────────────
  const TOASTS = {
    on: ['File Reputation Scanner is on', 'Files you download are now checked before you open them. You can turn it off anytime in Settings.'],
    off: ['File Reputation Scanner is off', 'Files you download are no longer checked. You can turn it on again in Settings.'],
  };
  function toastHTML(kind) {
    const [t, x] = TOASTS[kind];
    return `<div class="wc-toast wc-toast-${kind}">
  <div class="wc-toast-hd">${w()}Web Companion<i></i>···&nbsp;&nbsp;&nbsp;&nbsp;${X('#555', 11)}</div>
  <p class="wc-toast-t">${t}</p><p class="wc-toast-x">${x}</p>
</div>`;
  }

  /** The whole Web Companion layer (1422×800, scaled by .wc-space). The desktop kit draws the cursor and click ring. */
  function spaceHTML() {
    return `<div class="wc-space">
  ${appHTML()}
  <div class="wc-dim"></div>
  ${updateDialogHTML()}
  ${consentDialogHTML()}
  ${installerHTML()}
  ${toastHTML('on')}
  ${toastHTML('off')}
</div>`;
  }

  root.WebCompanionUI = { SPACE, spaceHTML, appHTML, updateDialogHTML, consentDialogHTML, installerHTML, toastHTML };
})(typeof window !== 'undefined' ? window : globalThis);
