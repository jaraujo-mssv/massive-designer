/*
 * PC Cleaner UI for the screen recording: the tray toasts, the update screen, Windows Settings › Installed apps, the new
 * uninstall screen and PC Cleaner's main window (Home, Toolbox, Automatic Scan and System Monitoring). Rebuilt from the
 * Avanquest screenshots (Screenshots/PC Cleaner/, 1280×800) in a 1422×800 screen space that .pcc-space scales 1.35×
 * to fill 1920×1080. Styles: pcc.css. Copy: content/avanquest/pc-cleaner.md, and Massive's consent word for word.
 *
 * Every builder returns markup for the resting state; js/pcc-story.js reveals parts with inline styles.
 */
(function (root) {
  'use strict';

  const SPACE = { w: 1422, h: 800, scale: 1.35 };

  // ── Small vector pieces ───────────────────────────────────────────────
  const TICK = '<svg width="11" height="11" viewBox="0 0 11 11"><path d="M1.6 5.6l2.6 2.6L9.4 2.8" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const CHECK_G = '<svg width="18" height="18" viewBox="0 0 18 18"><circle cx="9" cy="9" r="9" fill="#5cb647"/><path d="M5 9.3l2.6 2.6L13 6.4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const X = (c = '#222', s = 14, w = 1.6) => `<svg width="${s}" height="${s}" viewBox="0 0 14 14"><path d="M2 2l10 10M12 2L2 12" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/></svg>`;
  const GEAR = (c = '#444', s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/></svg>`;
  const GEAR_FILL = '<svg width="22" height="22" viewBox="0 0 24 24"><path fill="#fff" d="M10.3 2h3.4l.5 2.6a7.6 7.6 0 0 1 1.9 1.1l2.5-.9 1.7 2.9-2 1.7a7.7 7.7 0 0 1 0 2.2l2 1.7-1.7 2.9-2.5-.9a7.6 7.6 0 0 1-1.9 1.1l-.5 2.6h-3.4l-.5-2.6a7.6 7.6 0 0 1-1.9-1.1l-2.5.9-1.7-2.9 2-1.7a7.7 7.7 0 0 1 0-2.2l-2-1.7 1.7-2.9 2.5.9a7.6 7.6 0 0 1 1.9-1.1zM12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z"/></svg>';
  const HELP = '<svg width="21" height="21" viewBox="0 0 20 20"><circle cx="10" cy="10" r="10" fill="#fff"/><path d="M7.4 7.6a2.6 2.6 0 1 1 3.6 2.4c-.7.3-1 .8-1 1.5v.6" fill="none" stroke="#585858" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="15" r="1.2" fill="#585858"/></svg>';
  const MIN = (c = '#fff') => `<svg width="18" height="18" viewBox="0 0 18 18"><path d="M2 9h14" stroke="${c}" stroke-width="2"/></svg>`;
  const CHEV = (c = '#222') => `<svg width="11" height="11" viewBox="0 0 12 12"><path d="M2.5 4.5L6 8l3.5-3.5" fill="none" stroke="${c}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const leaf = (s) => `<span class="pcc-leaf" style="width:${s}px;height:${s}px"></span>`;

  /** A checkbox; js/pcc-story.js fades its .pcc-tick in and out. */
  const cb = (cls = '', on = false) => `<span class="pcc-cb ${cls}"><i class="pcc-tick"${on ? ' style="opacity:1"' : ''}>${TICK}</i></span>`;

  // Massive's consent, word for word (onelaunch-file-scanning); only the opening and the button's name change.
  const consent = (button) => `<div class="pcc-consent">
    <p>To help keep PC Cleaner free, please let Massive use a small amount of your device's free resources and IP address to download public web data. Your participation is optional, and you may opt out anytime. Pressing ${button} indicates that you agree to Massive's license and privacy policy. You can opt out at any time after opting in.</p>
    <div class="pcc-links"><span>Massive FAQ</span><span>Massive License</span><span>Massive Privacy Policy</span></div>
  </div>`;

  // PC Cleaner's own free settings (Automatic Scan and System Monitoring, 060830): nothing on the Register list.
  const FREE = [
    ['Scheduled scans', 'Every day at 12:00 PM'],
    ['Automatically run scan at startup', 'Each time Windows starts'],
    ['System monitor messages', 'Issues affecting PC performance'],
  ];

  // ── The tray toast (060906) ───────────────────────────────────────────
  const TOASTS = {
    update: ['PC Cleaner was updated', 'Complete your setup to finish the update.', 'Complete setup'],
    done: ['Your free features are on', '', 'Ok, thanks'],
    off: ['Network sharing is off', 'Enabling this keeps PC Cleaner free.', 'Enable'],
  };
  function toastHTML(kind) {
    const [t, x, btn] = TOASTS[kind];
    return `<div class="pcc-toast pcc-toast-${kind}">
  <div class="pcc-toast-hd">PC HelpSoft PC Cleaner<i></i><span>${GEAR('#444', 17)}</span><span>${X('#333', 13)}</span></div>
  <div class="pcc-toast-body">${leaf(46)}<p class="pcc-toast-t">${t}</p>${x ? `<p class="pcc-toast-x">${x}</p>` : ''}<span class="pcc-toast-btn">${btn}</span></div>
</div>`;
  }

  /** The uninstaller window's header (061152): leaf, "PC Cleaner", EN ⌄, ×. */
  const uHead = () => `<div class="pcc-uh">${leaf(40)}<span class="pcc-uh-name">PC Cleaner</span><i></i><span class="pcc-uh-lang">EN ${CHEV()}</span>${X('#333', 15)}</div>`;

  // ── Flow A: the update screen ─────────────────────────────────────────
  function updateHTML() {
    return `<div class="pcc-upd">
  ${uHead()}
  <div class="pcc-ub">
    <p class="pcc-uh1">We just updated PC Cleaner</p>
    <p class="pcc-us">Complete your setup. Tick what you'd like on: all of it is free.</p>
    <div class="pcc-feats">
      ${FREE.map(([t, s], i) => `<div class="pcc-feat">${cb('pcc-upd-cb' + i)}<div><p class="pcc-feat-t">${t}</p><p class="pcc-feat-s">${s}</p></div></div>`).join('')}
    </div>
    ${consent('Accept')}
    <div class="pcc-ubtns"><span class="pcc-btn pcc-btn-alt pcc-decline">Decline</span><span class="pcc-btn pcc-btn-go pcc-accept">Accept</span></div>
  </div>
</div>`;
  }

  // ── Flow B: the new uninstall screen ──────────────────────────────────
  function recaptureHTML() {
    return `<div class="pcc-rec">
  ${uHead()}
  <div class="pcc-ub">
    <p class="pcc-uh1">Keep your computer running smoothly</p>
    <p class="pcc-us">You'll miss this if you uninstall PC Cleaner:</p>
    <div class="pcc-miss">
      <div><p class="pcc-miss-k">Your last scan found</p><p class="pcc-miss-v">2.3 GB, 118 items</p><p class="pcc-miss-k">available for cleaning</p></div>
      <div><p class="pcc-miss-k">Free in PC Cleaner</p><ul>${FREE.map(([t]) => `<li>${CHECK_G}${t}</li>`).join('')}</ul></div>
    </div>
    ${consent('Keep')}
    <div class="pcc-ubtns"><span class="pcc-btn pcc-btn-alt pcc-uninstall">Uninstall</span><span class="pcc-btn pcc-btn-go pcc-keep">Keep</span></div>
  </div>
</div>`;
  }

  // ── Windows Settings › Apps › Installed apps (dark) ───────────────────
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
  // PC HelpSoft Driver Updater's icon, simplified from the desktop shortcut: a monitor with a green leaf.
  const DU_ICON = '<svg class="pcc-ws-row-ico" viewBox="0 0 32 32"><rect x="2" y="5" width="24" height="17" rx="2" fill="#2f80ed"/><rect x="4" y="7" width="20" height="13" fill="#6fb6ff"/><path d="M11 22h6v4h-6z" fill="#9aa4b2"/><path d="M7 27h14" stroke="#9aa4b2" stroke-width="2"/><path d="M18 30c0-7 5-12 13-12 0 8-5 12-13 12z" fill="#67b346"/></svg>';

  function settingsHTML() {
    return `<div class="pcc-ws">
  <div class="pcc-ws-tb">Settings<i></i><span>${MIN('#e6e6e6')}</span><span><svg width="12" height="12"><rect x=".5" y=".5" width="11" height="11" fill="none" stroke="#e6e6e6"/></svg></span><span>${X('#e6e6e6', 12, 1.2)}</span></div>
  <div class="pcc-ws-side">
    <div class="pcc-ws-find">Find a setting <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#c5c5c5" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg></div>
    ${Object.keys(WS_ICON).map((k) => `<div class="pcc-ws-nav${k === 'Apps' ? ' is-on' : ''}">${wsIco(k)}${k}</div>`).join('')}
  </div>
  <div class="pcc-ws-main">
    <p class="pcc-ws-h">Apps <span>›</span> Installed apps</p>
    <div class="pcc-ws-search">PC <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#c5c5c5" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg></div>
    <p class="pcc-ws-count"><span>2 apps found</span><span>Sort by: Name ⌄</span></p>
    <div class="pcc-ws-row"><span class="pcc-leaf pcc-ws-row-ico"></span><div><p class="pcc-ws-row-t">PC Cleaner</p><p class="pcc-ws-row-s">PC HelpSoft &nbsp;|&nbsp; 11/27/2026</p></div><i></i><span class="pcc-ws-dots pcc-ws-dots-pcc">···</span></div>
    <div class="pcc-ws-row">${DU_ICON}<div><p class="pcc-ws-row-t">PC HelpSoft Driver Updater</p><p class="pcc-ws-row-s">PC HelpSoft &nbsp;|&nbsp; 11/30/2026</p></div><i></i><span class="pcc-ws-dots">···</span></div>
    <div class="pcc-ws-menu"><p class="pcc-ws-mi is-off">Modify</p><p class="pcc-ws-mi pcc-ws-mi-un">Uninstall</p></div>
    <div class="pcc-ws-fly"><p>This app and its related info will be uninstalled.</p><span class="pcc-ws-fly-btn">Uninstall</span></div>
  </div>
</div>`;
  }

  // ── PC Cleaner's main window ──────────────────────────────────────────
  // Tab glyphs, drawn after the screenshots' white icons (they take the tab's text colour).
  const TAB = {
    home: '<svg width="20" height="20" viewBox="0 0 20 20"><path d="M10 2.5L1.5 10h2.6v7.5h4.4v-5h3v5h4.4V10h2.6z" fill="currentColor"/></svg>',
    clean: '<svg width="22" height="20" viewBox="0 0 22 20"><path d="M3 6.5c0-1.5 3.6-2.6 8-2.6s8 1.1 8 2.6v8.6c0 1.6-3.6 2.9-8 2.9s-8-1.3-8-2.9z" fill="currentColor"/><path d="M3 6.5c0 1.5 3.6 2.6 8 2.6s8-1.1 8-2.6" fill="none" stroke="#585858" stroke-width="1.4"/><path d="M14 11.5c2.8-.6 5.6.4 6 2.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    security: '<svg width="20" height="20" viewBox="0 0 20 20"><path d="M10 1.5l7 2.6v5.2c0 4.4-3 7.7-7 9.2-4-1.5-7-4.8-7-9.2V4.1z" fill="currentColor"/><path d="M10 6l1.2 2.6 2.8.3-2.1 1.9.6 2.8L10 12.2l-2.5 1.4.6-2.8L6 8.9l2.8-.3z" fill="#585858"/></svg>',
    optimize: '<svg width="22" height="20" viewBox="0 0 22 20"><path d="M3 16a8 8 0 0 1 16 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="3 2.2"/><path d="M11 16l4.5-6.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    toolbox: '<svg width="20" height="20" viewBox="0 0 20 20"><path d="M3 2.5l2.6 1.2.6 2.6 7.6 7.6 1.6-.2 2.8 2.8-2 2-2.8-2.8.2-1.6L6.2 6.5 3.6 5.9 2.4 3.3z" fill="currentColor"/><path d="M12.2 2.4a3.6 3.6 0 0 1 4.9 4.4l-1.7-.5-1.3-1.3-.5-1.7zM4.6 15.4l4-4 1.4 1.4-4 4a1 1 0 0 1-1.4-1.4z" fill="currentColor"/></svg>',
  };
  const tab = (k, label) => `<span class="pcc-tab pcc-tab-${k}"><i class="pcc-tab-bg"></i><span><span class="pcc-tab-g">${TAB[k]}</span>${label}</span></span>`;

  const CARDS = [
    ['license', 'License Keys', 'Collect and manage license keys for all of your software programs'],
    ['report', 'Cleaning Report', 'Check how well you are doing keeping your PC clean and optimized'],
    ['drivers', 'Device Drivers', 'Get an up to date list of the device drivers on your system'],
    ['autoscan', 'Automatic Scan and System Monitoring', 'Schedule scans and receive notifications of issues affecting PC performance'],
    ['popup', 'Manage Popup Notifications', 'Review and manage the sites sending you popup notifications'],
    ['driverupdater', 'PC HelpSoft Driver Updater', 'Run a scan to check your PC for outdated drivers', 'Install program'],
    ['recovery', 'Data Recovery', 'Recover documents, photos or music', 'Pro Feature'],
    ['exclusion', 'Exclusion List', 'Select items to exclude from future scans'],
  ];
  const card = ([k, t, s, badge]) => `<div class="pcc-card pcc-card-${k}"><i class="pcc-card-hov"></i><span class="pcc-card-ico" style="background-image:url(assets/pc-cleaner/tb-${k}.png)${k === 'popup' ? ';filter:grayscale(1) brightness(.62)' : ''}"></span><div><p class="pcc-card-t">${t}</p><p class="pcc-card-s">${s}</p></div>${badge ? `<span class="pcc-badge">${badge}</span>` : ''}</div>`;

  function appHTML() {
    return `<div class="pcc-app">
  <div class="pcc-tb">${leaf(40)}<span class="pcc-tb-name"><small>PC HelpSoft</small><b>PC Cleaner</b></span><i></i>
    <span class="pcc-tb-ico">${HELP}</span><span class="pcc-tb-ico">${GEAR_FILL}</span><span class="pcc-tb-ico">${MIN()}</span><span class="pcc-tb-ico">${X('#fff', 16, 2)}</span></div>
  <div class="pcc-tabs">${tab('home', 'Home')}${tab('clean', 'Clean Up')}${tab('security', 'Security')}${tab('optimize', 'Optimize')}${tab('toolbox', 'Toolbox')}</div>
  <div class="pcc-body">
    <div class="pcc-pg-home"></div>
    <div class="pcc-pg-toolbox">
      <p class="pcc-tbx-h">Tools and Applications to help you safely manage your computer</p>
      <div class="pcc-tbx-grid">${CARDS.map(card).join('')}</div>
    </div>
    <div class="pcc-pg-auto">
      <div class="pcc-auto-hd"><span class="pcc-card-ico" style="background-image:url(assets/pc-cleaner/auto-head.png)"></span><div><p class="pcc-auto-t">Automatic Scan and System Monitoring</p><p class="pcc-auto-s">Stay informed about issues affecting PC performance with scheduled scans and notifications</p></div></div>
      <div class="pcc-auto">
        <p class="pcc-sec">Scheduled scans</p>
        <div class="pcc-row">${cb('', true)}Enable scheduled scans</div>
        <div class="pcc-freq">Frequency <span class="pcc-sel">Daily ${CHEV('#444')}</span><span class="pcc-sel" style="gap:16px">12:00&nbsp;&nbsp;PM ${CHEV('#444')}</span></div>
        <div class="pcc-row">${cb()}Automatically run scan at startup</div>
        <p class="pcc-sec" style="margin-top:12px !important">System monitoring</p>
        <div class="pcc-row">${cb('', true)}System monitor messages</div>
        <div class="pcc-mrow">${cb('pcc-mcb', true)}<div>
          <p class="pcc-mrow-t">Help keep PC Cleaner free with Massive <span class="pcc-new">NEW</span></p>
          <p class="pcc-mrow-s">Massive uses a small amount of this PC's free resources and IP address to download public web data. Untick to stop Massive: your free features stay on.</p>
          <div class="pcc-links"><span>Massive FAQ</span><span>Massive License</span><span>Massive Privacy Policy</span></div>
        </div></div>
      </div>
      <div class="pcc-auto-btns"><span class="pcc-btn pcc-btn-alt">Close</span><span class="pcc-btn pcc-btn-go pcc-save">Save</span></div>
    </div>
  </div>
</div>`;
  }

  /** The whole PC Cleaner layer (1422×800, scaled by .pcc-space). The desktop kit draws the cursor and click ring. */
  function spaceHTML() {
    return `<div class="pcc-space">
  ${appHTML()}
  ${settingsHTML()}
  ${updateHTML()}
  ${recaptureHTML()}
  ${toastHTML('update')}
  ${toastHTML('done')}
  ${toastHTML('off')}
</div>`;
  }

  root.PcCleanerUI = { SPACE, spaceHTML, appHTML, settingsHTML, updateHTML, recaptureHTML, toastHTML };
})(typeof window !== 'undefined' ? window : globalThis);
