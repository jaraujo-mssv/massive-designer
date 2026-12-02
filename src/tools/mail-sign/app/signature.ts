// The email signature: the form's fields, the checks on them, and the HTML and plain text built from them.
// The HTML is for mail apps, not browsers: tables and inline styles only, no <style>, classes, SVG or web
// fonts, and the one image (the logo PNG) linked by an absolute URL.

export interface Fields {
  name: string;
  pronouns: string;
  title: string;
  email: string;
  phone: string;
  linkedin: string;
  x: string;
  github: string;
  booking: string;
}

export type FieldId = keyof Fields;

export const EMPTY: Fields = {
  name: "",
  pronouns: "",
  title: "",
  email: "",
  phone: "",
  linkedin: "",
  x: "",
  github: "",
  booking: "",
};

/** Massive's own pages (the joinmassive.com footer), used when a person leaves theirs empty. */
export const COMPANY_LINKS = {
  linkedin: "https://www.linkedin.com/company/joinmassive/",
  x: "https://x.com/joinmassive",
} as const;

export const WEBSITE = { href: "https://joinmassive.com", label: "joinmassive.com" };

/** Made by scripts/mail-sign/logo.mjs at 3× this size; keep the two in step. */
export const LOGO = { path: "/email-signature/massive-logo.png", width: 132, height: 45 };

/** Gmail refuses a signature longer than this many characters. */
export const GMAIL_LIMIT = 10_000;

// The light register (brand/BRAND.md), as solid colours: mail apps handle alpha badly.
const INK = "#171615";
const INK_MID = "#5d5c5b"; // ink at 70% on white
const INK_DIM = "#8b8b8a"; // ink at 50% on white
const RULE = "#dedede"; // ink at 14% on white
const PAPER_RED = "#d54635";
const FONT = "Outfit,'Helvetica Neue',Helvetica,Arial,sans-serif";

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** A web link as typed ("joinmassive.com", "https://…"): the full URL, or null if it isn't one. */
function webUrl(raw: string): string | null {
  let text = raw.trim();
  if (text.startsWith("//")) text = `https:${text}`;
  else if (!/^https?:\/\//i.test(text)) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(text)) return null; // another scheme (javascript:, ftp: …)
    text = `https://${text}`;
  }
  try {
    const url = new URL(text);
    return url.hostname.includes(".") ? url.href : null;
  } catch {
    return null;
  }
}

const onHost = (href: string, hosts: string[]) => {
  const host = new URL(href).hostname.replace(/^www\./, "");
  return hosts.some((h) => host === h || host.endsWith(`.${h}`));
};

interface Profile {
  label: string;
  /** Where a bare handle ("@jose", "jose") goes. */
  handleBase: string;
  hosts: string[];
}

const PROFILES: Record<"linkedin" | "x" | "github", Profile> = {
  linkedin: { label: "LinkedIn", handleBase: "https://www.linkedin.com/in/", hosts: ["linkedin.com"] },
  x: { label: "X", handleBase: "https://x.com/", hosts: ["x.com", "twitter.com"] },
  github: { label: "GitHub", handleBase: "https://github.com/", hosts: ["github.com"] },
};

/** A profile as typed: a handle or a link. Empty is "", an unusable value an error message. */
function profileUrl(raw: string, profile: Profile): { href: string } | { error: string } | null {
  const text = raw.trim();
  if (!text) return null;
  if (/^@?[A-Za-z0-9_-]+$/.test(text)) return { href: profile.handleBase + text.replace(/^@/, "") };
  // "in/jose" for LinkedIn.
  const href = webUrl(profile === PROFILES.linkedin && /^in\//i.test(text) ? `linkedin.com/${text}` : text);
  if (!href) return { error: "Not a link" };
  if (!onHost(href, profile.hosts)) return { error: `Not a ${profile.label} link` };
  return { href };
}

function bookingUrl(raw: string): { href: string } | { error: string } | null {
  if (!raw.trim()) return null;
  const href = webUrl(raw);
  return href ? { href } : { error: "Not a link" };
}

const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);

/** "+1 (555) 010-2030" → "tel:+15550102030"; null when there are no digits. */
function telHref(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  return `tel:${phone.trim().startsWith("+") ? "+" : ""}${digits}`;
}

/** What's wrong with each field, for the hint under it. Empty fields are fine (only the name is needed). */
export function fieldErrors(fields: Fields): Partial<Record<FieldId, string>> {
  const errors: Partial<Record<FieldId, string>> = {};
  const email = fields.email.trim();
  if (email && !isEmail(email)) errors.email = "Not an email address";
  if (fields.phone.trim() && !telHref(fields.phone)) errors.phone = "No digits in it";
  for (const id of ["linkedin", "x", "github"] as const) {
    const result = profileUrl(fields[id], PROFILES[id]);
    if (result && "error" in result) errors[id] = result.error;
  }
  const booking = bookingUrl(fields.booking);
  if (booking && "error" in booking) errors.booking = booking.error;
  return errors;
}

export interface SignatureLink {
  label: string;
  href: string;
}

/** The links row: the person's LinkedIn and X (Massive's when empty), then GitHub and a booking link if given. */
export function signatureLinks(fields: Fields): SignatureLink[] {
  const links: SignatureLink[] = [];
  for (const id of ["linkedin", "x", "github"] as const) {
    const result = profileUrl(fields[id], PROFILES[id]);
    const href = result && "href" in result ? result.href : id === "github" ? null : COMPANY_LINKS[id];
    if (href) links.push({ label: PROFILES[id].label, href });
  }
  const booking = bookingUrl(fields.booking);
  if (booking && "href" in booking) links.push({ label: "Book a meeting", href: booking.href });
  return links;
}

const style = (rules: Record<string, string | number>) =>
  Object.entries(rules)
    .map(([key, value]) => `${key}:${value}`)
    .join(";");

const linkStyle = (color: string, weight = 400) =>
  style({ color, "text-decoration": "none", "font-weight": weight });

/** One line of the details column. */
const line = (html: string, extra: Record<string, string | number> = {}) =>
  `      <div style="${style({ "font-size": "13px", "line-height": "20px", color: INK, ...extra })}">${html}</div>`;

/**
 * The signature as HTML, side by side: the logo, a thin rule, then name, title, contact and links.
 * `assetBase` is the site the logo is linked from (the live site, in anything copied).
 */
export function signatureHtml(fields: Fields, assetBase: string): string {
  const name = fields.name.trim();
  const pronouns = fields.pronouns.trim();
  const title = fields.title.trim();
  const email = fields.email.trim();
  const phone = fields.phone.trim();
  const tel = telHref(phone);

  const lines: string[] = [];
  lines.push(
    line(
      escapeHtml(name || "Your name") +
        (pronouns
          ? ` <span style="${style({ "font-weight": 400, color: INK_DIM, "font-size": "13px" })}">(${escapeHtml(pronouns)})</span>`
          : ""),
      { "font-size": "15px", "line-height": "22px", "font-weight": 700, ...(name ? {} : { color: INK_DIM }) },
    ),
  );
  if (title) lines.push(line(escapeHtml(title), { color: INK_MID }));

  const contact: string[] = [];
  if (phone) contact.push(tel ? `<a href="${tel}" style="${linkStyle(INK)}">${escapeHtml(phone)}</a>` : escapeHtml(phone));
  if (email) {
    contact.push(
      isEmail(email)
        ? `<a href="mailto:${escapeHtml(email)}" style="${linkStyle(INK)}">${escapeHtml(email)}</a>`
        : escapeHtml(email),
    );
  }
  contact.forEach((html, i) => lines.push(line(html, i === 0 ? { "padding-top": "6px" } : {})));
  lines.push(
    line(`<a href="${WEBSITE.href}" style="${linkStyle(PAPER_RED, 600)}">${WEBSITE.label}</a>`, contact.length ? {} : { "padding-top": "6px" }),
  );

  const links = signatureLinks(fields);
  if (links.length) {
    // Each link stays on one line; a narrow screen breaks the row after a dot.
    const separator = `<span style="${style({ color: INK_DIM })}">&nbsp;&middot; </span>`;
    lines.push(
      line(
        links
          .map((l) => `<a href="${escapeHtml(l.href)}" style="${linkStyle(PAPER_RED)};white-space:nowrap">${l.label}</a>`)
          .join(separator),
      ),
    );
  }

  const logoSrc = `${assetBase}${LOGO.path}`;
  return [
    `<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="${style({ "border-collapse": "collapse", "font-family": FONT, color: INK })}">`,
    `  <tr>`,
    `    <td valign="middle" style="${style({ padding: "0 16px 0 0", "vertical-align": "middle" })}">`,
    `      <a href="${WEBSITE.href}" style="text-decoration:none"><img src="${escapeHtml(logoSrc)}" width="${LOGO.width}" height="${LOGO.height}" alt="Massive" style="${style({ display: "block", border: 0, width: `${LOGO.width}px`, height: `${LOGO.height}px` })}"></a>`,
    `    </td>`,
    `    <td valign="middle" style="${style({ padding: "0 0 0 16px", "border-left": `1px solid ${RULE}`, "vertical-align": "middle", "font-family": FONT })}">`,
    ...lines,
    `    </td>`,
    `  </tr>`,
    `</table>`,
  ].join("\n");
}

/** The signature as plain text, for the Gmail phone apps (their signature setting takes text only). */
export function signatureText(fields: Fields): string {
  const name = fields.name.trim() || "Your name";
  const pronouns = fields.pronouns.trim();
  const title = fields.title.trim();
  const lines = [
    pronouns ? `${name} (${pronouns})` : name,
    title ? `${title}, Massive` : "Massive",
    fields.phone.trim(),
    fields.email.trim(),
    WEBSITE.label,
    ...signatureLinks(fields).map((l) => `${l.label}: ${l.href}`),
  ];
  return lines.filter(Boolean).join("\n");
}
