import { fileUrl, startOfDay, type Post } from "@/tools/social-media-post/app/state";
import type { AuthorProfile } from "@/tools/social-media-post/types";

const DAY = 24 * 60 * 60 * 1000;
const daysFrom = (today: Date, d: Date) => Math.round((startOfDay(d).getTime() - today.getTime()) / DAY);

/**
 * In the order they go out: the coming posts first, the soonest on top; then the ones without a date (the newest week
 * first); then the past ones, the latest on top.
 */
export function queueGroups(posts: Post[], today: Date): { id: string; label: string; posts: Post[] }[] {
  const at = (p: Post) => (p.when?.getTime() ?? 0) + Number((p.time ?? "00:00").replace(":", ""));
  const week = (p: Post) => Number(p.week.match(/\d+/)?.[0] ?? 0);
  const dated = posts.filter((p) => p.when).sort((a, b) => at(a) - at(b));
  const isPast = (p: Post) => daysFrom(today, p.when!) < 0;
  return [
    { id: "upcoming", label: "Coming up", posts: dated.filter((p) => !isPast(p)) },
    { id: "undated", label: "No date yet", posts: posts.filter((p) => !p.when).sort((a, b) => week(b) - week(a)) },
    { id: "past", label: "Past", posts: dated.filter(isPast).reverse() },
  ].filter((g) => g.posts.length > 0);
}

const driveId = (link: string | undefined) => link?.match(/\/d\/([\w-]{20,})|[?&]id=([\w-]{20,})/)?.slice(1).find(Boolean);

/**
 * The image the post goes out with, or null for a text post: our finished file, else its project rendered at full size
 * (the thumbnails are too small), else the Drive file, which loads with the browser's Google sign-in. No image yet, or
 * a live post that went out with another image or none, is shown as text only.
 */
export function imageOf(post: Post, files: Set<string>): { src: string; from: "file" | "project" | "drive" } | null {
  const { plan } = post;
  if (post.state === "make" || post.state === "blocked" || post.state === "none") return null;
  if (plan.linkedin && plan.linkedin.image !== "ours") return null;
  if (plan.file && files.has(plan.file)) return { src: fileUrl(plan.file, { w: 1200 }), from: "file" };
  if (plan.project) return { src: `/api/render/${plan.project}.jpg?scale=1`, from: "project" };
  const id = driveId(plan.drive) ?? driveId(post.asset);
  return id ? { src: `https://lh3.googleusercontent.com/d/${id}=w1200`, from: "drive" } : null;
}

/** What LinkedIn writes beside the name: how long ago. A post that isn't out yet is as it'll look just after. */
export function ageLabel(post: Post, today: Date): string {
  const days = post.when ? -daysFrom(today, post.when) : 0;
  if (days <= 0) return "1h";
  if (days < 7) return `${days}d`;
  if (days < 30) return `${Math.floor(days / 7)}w`;
  if (days < 365) return `${Math.floor(days / 30)}mo`;
  return `${Math.floor(days / 365)}yr`;
}

/** The author's profile, by the name as the sheet writes it: in full, or a first name only one author has. */
export function authorOf(name: string, authors: Record<string, AuthorProfile>): AuthorProfile | null {
  if (authors[name]) return authors[name];
  const first = Object.entries(authors).filter(([k, a]) => k.split(" ")[0] === name || a.name.split(" ")[0] === name);
  return first.length === 1 ? first[0][1] : null;
}
