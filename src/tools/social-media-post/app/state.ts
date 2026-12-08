import { postKey } from "../key";
import type { LinkedInPost, Method, PlanEntry, SheetRow, SocialPosts, WriterSheet } from "../types";

/** Where a post's image stands. Worked out from the sheet, the plan and the files, never set by hand. */
export type ImageState = "make" | "blocked" | "upload" | "link" | "linked" | "posted" | "none";

export const STATES: { id: ImageState; label: string; hint: string }[] = [
  { id: "make", label: "To make", hint: "No image yet" },
  { id: "blocked", label: "Blocked", hint: "Waiting for something" },
  { id: "upload", label: "Ready to upload", hint: "Made: upload it to Drive" },
  { id: "link", label: "Ready to link", hint: "On Drive: paste its link in Asset" },
  { id: "linked", label: "Linked", hint: "Asset has its link" },
  { id: "posted", label: "Posted", hint: "Live on LinkedIn: nothing left to do" },
  { id: "none", label: "No image", hint: "Skipped: Asset says none, or a text post" },
];

export const LINKEDIN_IMAGE: Record<LinkedInPost["image"], { label: string; hint: string }> = {
  ours: { label: "Our image", hint: "It went out with our image" },
  other: { label: "Another image", hint: "It went out with an image that isn't ours" },
  none: { label: "Text only", hint: "It went out without an image" },
};

export const METHODS: { id: Method; label: string; hint: string }[] = [
  { id: "capture", label: "Capture", hint: "The real thing: a headline, a photo, a document" },
  { id: "build", label: "Build", hint: "Made in HTML: numbers, charts, exact words" },
  { id: "generate", label: "Generate", hint: "A generated photo or cartoon" },
  { id: "hybrid", label: "Hybrid", hint: "A generated scene with HTML text" },
  { id: "reuse", label: "Reuse", hint: "Already made" },
  { id: "none", label: "None", hint: "No image needed" },
];

export type FlagId = "due" | "changed";

export interface Post extends SheetRow {
  key: string;
  sheet: WriterSheet;
  plan: PlanEntry;
  state: ImageState;
  /** The first line of the draft. */
  hook: string;
  /** Its day (local midnight) and time, when the sheet's date can be read. */
  when: Date | null;
  time: string | null;
  flags: FlagId[];
}

const isLink = (s: string) => /^https?:\/\//i.test(s);

/** The sheet's Status (and Clears it, Live link) is left out on purpose: the only question here is whether a post has
 * its image, and if not, making it. A post found live on LinkedIn needs nothing more, whatever went out with it. */
export function imageState(row: SheetRow, plan: PlanEntry, files: Set<string>): ImageState {
  if (plan.linkedin) return "posted";
  if (isLink(row.asset)) return "linked";
  if (row.asset.toLowerCase() === "none" || plan.method === "none") return "none";
  if (/^text post$/i.test(row.media)) return "none";
  if (plan.drive) return "link";
  if (plan.file && files.has(plan.file)) return "upload";
  return plan.blocker ? "blocked" : "make";
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** The sheets write dates by hand: "8:30 AM Nov 24, 2026", "Dec 1, 0815hrs photo 3", "25th November", "2026-12-01 9:00 AM". */
export function parseWhen(text: string, today: Date): { when: Date | null; time: string | null } {
  const iso = text.match(/(\d{4})-(\d{2})-(\d{2})/);
  const monthFirst = text.match(/([A-Za-z]{3,9})\.?\s+(\d{1,2})(?!\d)/);
  const dayFirst = text.match(/(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})/);
  const month = (name: string) => MONTHS.indexOf(name.slice(0, 3).toLowerCase());

  let when: Date | null = null;
  const year = Number(text.match(/\b(20\d{2})\b/)?.[1] ?? today.getFullYear());
  if (iso) when = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  else if (monthFirst && month(monthFirst[1]) >= 0) when = new Date(year, month(monthFirst[1]), Number(monthFirst[2]));
  else if (dayFirst && month(dayFirst[2]) >= 0) when = new Date(year, month(dayFirst[2]), Number(dayFirst[1]));

  const clock = text.match(/(\d{1,2}):(\d{2})\s*([AP]M)/i);
  const hours = text.match(/\b(\d{2})(\d{2})\s*hrs/i);
  let time: string | null = null;
  if (clock) {
    const h = (Number(clock[1]) % 12) + (clock[3].toUpperCase() === "PM" ? 12 : 0);
    time = `${String(h).padStart(2, "0")}:${clock[2]}`;
  } else if (hours) time = `${hours[1]}:${hours[2]}`;
  return { when, time };
}

const DAY = 24 * 60 * 60 * 1000;
export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const daysFrom = (today: Date, d: Date) => Math.round((startOfDay(d).getTime() - startOfDay(today).getTime()) / DAY);

function flagsOf(row: SheetRow, plan: PlanEntry, state: ImageState, when: Date | null, today: Date): FlagId[] {
  if (state === "none" || state === "posted") return [];
  const flags: FlagId[] = [];
  const days = when ? daysFrom(today, when) : null;
  if (days !== null && days >= 0 && days <= 3 && state !== "linked") flags.push("due");
  if (plan.draftHash && plan.draftHash !== row.draftHash) flags.push("changed");
  return flags;
}

export function buildPosts(data: SocialPosts, today: Date): Post[] {
  const files = new Set(data.files);
  return data.writers.flatMap((sheet) =>
    sheet.rows.map((row) => {
      const key = postKey(sheet.name, row);
      const plan = data.plan[key] ?? {};
      const state = imageState(row, plan, files);
      const { when, time } = parseWhen(row.scheduled, today);
      const hook = row.draft.split("\n").find((l) => l.trim()) ?? "";
      return { ...row, key, sheet, plan, state, hook, when, time, flags: flagsOf(row, plan, state, when, today) };
    }),
  );
}

/**
 * The furthest date first, down to the oldest: the posts without a date on top (not scheduled yet, the newest week
 * first), then the dated ones from the latest down, split at today.
 */
export function groupPosts(posts: Post[], today: Date): { id: string; label: string; posts: Post[] }[] {
  const at = (p: Post) => (p.when?.getTime() ?? 0) + Number((p.time ?? "00:00").replace(":", ""));
  const week = (p: Post) => Number(p.week.match(/\d+/)?.[0] ?? 0);
  const undated = posts.filter((p) => !p.when).sort((a, b) => week(b) - week(a));
  const dated = posts.filter((p) => p.when).sort((a, b) => at(b) - at(a));
  const isPast = (p: Post) => daysFrom(today, p.when!) < 0;
  return [
    { id: "undated", label: "No date yet", posts: undated },
    { id: "upcoming", label: "Coming up", posts: dated.filter((p) => !isPast(p)) },
    { id: "past", label: "Past", posts: dated.filter(isPast) },
  ].filter((g) => g.posts.length > 0);
}

export const cellOf = (post: Post) => `K${post.row}`;
export const cellUrl = (post: Post) =>
  `https://docs.google.com/spreadsheets/d/${post.sheet.sheetId}/edit?gid=${post.sheet.gid}#gid=${post.sheet.gid}&range=${cellOf(post)}`;

export const fileUrl = (file: string, opts: { w?: number; download?: boolean } = {}) =>
  `/api/social-posts/file?path=${encodeURIComponent(file)}${opts.w ? `&w=${opts.w}` : ""}${opts.download ? "&download=1" : ""}`;

/** The picture to show for a post: its finished image, or its project's thumbnail. */
export const thumbOf = (post: Post, w: number) =>
  post.state === "upload" || post.state === "link" || post.state === "linked" || post.state === "posted"
    ? post.plan.file
      ? fileUrl(post.plan.file, { w })
      : post.plan.project
        ? `/image-projects/${post.plan.project}/thumb.jpg`
        : null
    : null;

export function dateLabel(post: Post, today: Date): string {
  if (!post.when) return post.scheduled || "No date";
  const days = daysFrom(today, post.when);
  const day =
    days === 0
      ? "Today"
      : days === 1
        ? "Tomorrow"
        : post.when.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  return post.time ? `${day}, ${post.time}` : day;
}
