/*
 * VcUI — the PC half of the desk (frames 4–7): the page's own Windows mockups, as one layer over the desktop.
 *   · Video Converter's installer on its Terms of Service page, with Massive's consent and an empty box
 *     (InstallerScreen, copied from what-does-consent-look-like/compositions/05-pc-install.html; the disclosure is
 *     word for word there, and the same text is on joinmassive.com/consent)
 *   · Windows Settings › Apps › Installed apps, searched for "video converter" (the page's Pillar 04 mockup; the window
 *     itself is pc-cleaner-free-users-3d's, in js/pcc-ui.js)
 *
 *   VcUI.spaceHTML()   the layer: a 1422×800 space scaled 1.35 to the 1920×1080 frame, like PC Cleaner's
 */
(function () {
  const X = (c = '#222', s = 14, w = 1.6) => `<svg width="${s}" height="${s}" viewBox="0 0 14 14"><path d="M2 2l10 10M12 2L2 12" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/></svg>`;
  const MIN = (c = '#fff', s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 18 18"><path d="M2 9h14" stroke="${c}" stroke-width="2"/></svg>`;
  const FILM = (c = '#fff', s = 15) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/></svg>`;
  const CHECK = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
  const SEARCH = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#c5c5c5" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';

  // On-screen disclosure, verbatim from what-does-consent-look-like (and the consent page). Do not paraphrase.
  const DISCLOSURE =
    "To remove ads and get free content, please let Massive use a small amount of your device's free resources and IP address to download public web data. Your participation is optional, and you may opt out anytime. Pressing Accept indicates that you agree to the license and privacy policy. You can opt out at any time after opting in.";

  function installerHTML() {
    return `<div class="vc-inst">
  <div class="vc-inst-title"><span>Setup</span><i></i><b>${MIN('#3c3c3c', 11)}</b><b>${X('#3c3c3c', 11, 1.8)}</b></div>
  <div class="vc-inst-head">
    <div><p class="vc-h1">Terms of Service</p><p class="vc-h2">Please review and accept the terms to continue installing.</p></div>
    <span class="vc-logo">${FILM('#fff', 15)}</span>
  </div>
  <div class="vc-inst-body">
    <div class="vc-banner"></div>
    <p class="vc-disclosure">${DISCLOSURE}</p>
    <div class="vc-agree"><span class="vc-box"><span class="vc-tick">${CHECK}</span></span><span>I agree and want to continue</span></div>
    <div class="vc-learn"><p>Learn more:</p><p class="vc-links"><span>FAQ</span><span>License</span><span>Privacy Policy</span></p></div>
  </div>
  <div class="vc-inst-foot"><span class="vc-ver">Video Converter 1.0.4</span><span class="vc-btn vc-next">Next &gt;</span><span class="vc-btn">Cancel</span></div>
</div>`;
  }

  const WS_ICON = {
    Home: '<path d="M3 10.5L12 3l9 7.5V21h-6v-6h-6v6H3z"/>',
    System: '<rect x="2.5" y="4" width="19" height="13" rx="1.5"/><path d="M8 21h8M12 17v4"/>',
    'Bluetooth & devices': '<path d="M7 7l10 10-5 4V3l5 4L7 17"/>',
    'Network & internet': '<path d="M2 8.8a15 15 0 0 1 20 0M5 12.9a10 10 0 0 1 14 0M8.5 16.4a5 5 0 0 1 7 0M12 20h.01"/>',
    Personalization: '<path d="M14 4l6 6-9 9H5v-6z"/>',
    Apps: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    Accounts: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    'Time & language': '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  };
  const wsIco = (k) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${k === 'Apps' ? '#60cdff' : '#e8e8e8'}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${WS_ICON[k]}</svg>`;

  function settingsHTML() {
    return `<div class="vc-ws">
  <div class="vc-ws-tb">Settings<i></i><span>${MIN('#e6e6e6')}</span><span><svg width="12" height="12"><rect x=".5" y=".5" width="11" height="11" fill="none" stroke="#e6e6e6"/></svg></span><span>${X('#e6e6e6', 12, 1.2)}</span></div>
  <div class="vc-ws-side">
    <div class="vc-ws-find">Find a setting ${SEARCH}</div>
    ${Object.keys(WS_ICON).map((k) => `<div class="vc-ws-nav${k === 'Apps' ? ' is-on' : ''}">${wsIco(k)}${k}</div>`).join('')}
  </div>
  <div class="vc-ws-main">
    <p class="vc-ws-h">Apps <span>›</span> Installed apps</p>
    <div class="vc-ws-search">video converter ${SEARCH}</div>
    <p class="vc-ws-count"><span class="vc-ws-n"><b class="vc-n1">1 app found</b><b class="vc-n0">0 apps found</b></span><span>Sort by: Name ⌄</span></p>
    <div class="vc-ws-rowwrap"><div class="vc-ws-row"><span class="vc-ws-ico">${FILM('#fff', 18)}</span><div><p class="vc-ws-row-t">Video Converter 1.0.4</p><p class="vc-ws-row-s">8/19/2026</p></div><i></i><span class="vc-ws-size">128 MB</span><span class="vc-ws-dots">···</span></div></div>
    <div class="vc-ws-menu"><p class="vc-ws-mi is-off">Modify</p><p class="vc-ws-mi vc-ws-mi-un">Uninstall</p></div>
    <div class="vc-ws-fly"><p>This app and its related info will be uninstalled.</p><span class="vc-ws-fly-btn">Uninstall</span></div>
  </div>
</div>`;
  }

  function spaceHTML() {
    return `<div class="vc-space">${installerHTML()}${settingsHTML()}</div>`;
  }

  window.VcUI = { spaceHTML, DISCLOSURE };
})();
