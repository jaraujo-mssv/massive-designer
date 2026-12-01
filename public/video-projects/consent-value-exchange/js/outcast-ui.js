/*
 * OutcastUI — Outcast Weather's screens for the phone (frames 5–6), from the shipping Android app in
 * /Users/jochi/Code/Massive/outcast-weather-android (not the older outcast.html prototype):
 *   · the consent screen: app/src/main/res/layout/activity_consent.xml, copy from values/strings.xml word for word.
 *     The box starts unticked and Accept is disabled until it's ticked (ConsentActivity.kt: btnAccept.isEnabled =
 *     cbAgree.isChecked); disabled, Accept keeps its sage fill and its text dims (color/btn_accept_text.xml).
 *   · Settings: layout/fragment_settings.xml, Network › Pause contribution, then Display and Intelligence.
 * Android's "serif" and "sans-serif" are drawn in Georgia and Inter. Colours are values/colors.xml.
 *
 *   OutcastUI.screenHTML()   both screens stacked in one 400×890 dp screen, plus a touch ripple
 */
(function () {
  const WIFI = '<svg width="16" height="16" fill="none" stroke="#4E6B52" stroke-width="1.5" viewBox="0 0 24 24"><path d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0"/></svg>';
  const SUN = '<svg width="16" height="16" fill="none" stroke="#C4943A" stroke-width="1.5" viewBox="0 0 24 24"><path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.343l-.707-.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/></svg>';
  const WIND = '<svg width="16" height="16" fill="none" stroke="#4A6072" stroke-width="1.5" viewBox="0 0 24 24"><path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/></svg>';
  const STAR = '<svg width="16" height="16" fill="none" stroke="#C17F5A" stroke-width="1.5" viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg>';
  const status = `<div class="oc-status"><span>5:33</span><span class="oc-sys"><i class="oc-sig"></i><i class="oc-wifi"></i><i class="oc-bat"></i></span></div>`;
  const BULLETS = [
    'A small amount of your unused bandwidth is shared via the Massive network',
    'Your IP address may be used to access public websites',
    'No personal information is collected except your IP address',
    'You may opt out anytime from Settings',
  ];

  function consentHTML() {
    return `<div class="oc oc-consent">
  ${status}
  <div class="oc-pad">
    <p class="oc-name">Outcast</p>
    <p class="oc-tag">Weather, honestly.</p>
    <p class="oc-h">Before we start</p>
    <p class="oc-intro">To use Outcast, please let Massive use a small amount of your device's free resources and IP address to download public web data from the internet. This powers our community weather network.</p>
    <div class="oc-list">${BULLETS.map((b) => `<div class="oc-li"><i></i><span>${b}</span></div>`).join('')}</div>
    <p class="oc-legal">Pressing <b>Accept</b> indicates that you agree to <u>Massive's license</u> and <u>privacy policy</u>. See <u>Massive's FAQ</u> for details.</p>
  </div>
  <div class="oc-agree"><span class="oc-cb"><span class="oc-tick"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span></span><span>I agree and want to continue</span></div>
  <div class="oc-btns"><span class="oc-btn oc-decline">Decline</span><span class="oc-btn oc-accept">Accept</span></div>
</div>`;
  }

  const row = (ico, cls, title, sub, end) =>
    `<div class="oc-row"><span class="oc-ico ${cls}">${ico}</span><div class="oc-lbl"><p class="oc-rt">${title}</p>${sub ? `<p class="oc-rs">${sub}</p>` : ''}</div>${end}</div>`;
  const toggle = (on, cls = '') => `<span class="oc-tg${on ? ' is-on' : ''} ${cls}"><i></i></span>`;

  function settingsHTML() {
    return `<div class="oc oc-settings">
  ${status}
  <p class="oc-title">Settings</p>
  <div class="oc-scroll">
    <p class="oc-sec">Network</p>
    <div class="oc-group">${row(WIFI, 'si-green', 'Pause contribution', 'Temporarily stop sharing bandwidth', toggle(false, 'oc-pause'))}</div>
    <p class="oc-sec">Display</p>
    <div class="oc-group">${row(SUN, 'si-amber', 'Temperature', '', '<span class="oc-val">°C</span>')}${row(WIND, 'si-slate', 'Wind speed', '', '<span class="oc-val">m/s</span>')}</div>
    <p class="oc-sec">Intelligence</p>
    <div class="oc-group">${['Weather Tip', 'Daily Horoscope', 'Local News', 'On This Day', 'Quote of the Day'].map((t) => row(STAR, 'si-clay', t, '', toggle(true))).join('')}</div>
  </div>
</div>`;
  }

  function screenHTML() {
    return `<div class="oc-screen">${consentHTML()}${settingsHTML()}<span class="oc-ripple"></span></div>`;
  }

  window.OutcastUI = { screenHTML };
})();
