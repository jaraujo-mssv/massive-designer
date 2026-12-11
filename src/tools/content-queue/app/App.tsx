import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowSquareOut, LinkedinLogo } from "@phosphor-icons/react";
import { SidebarColumn, SidebarLayout, sidebarHeadingClass, sidebarInputClass } from "@/shared/components/SidebarLayout";
import { useFaces } from "@/tools/social-media-post/app/hooks/useFaces";
import { useSocialPosts } from "@/tools/social-media-post/app/hooks/useSocialPosts";
import { buildPosts, cellOf, dateLabel, fileUrl, startOfDay, STATES, type Post } from "@/tools/social-media-post/app/state";
import type { AuthorProfile } from "@/tools/social-media-post/types";
import { LinkedInPost } from "./components/LinkedInPost";
import { ageLabel, authorOf, imageOf, queueGroups } from "./queue";

const FILTERS = [
  { key: "author", label: "Author", of: (p: Post) => p.author },
  { key: "writer", label: "Writer", of: (p: Post) => p.sheet.name },
  { key: "week", label: "Week", of: (p: Post) => p.week },
] as const;

/** What the card leaves out, when it isn't the image the post goes out with. */
function imageNote(post: Post, shown: boolean, failed: boolean): string | null {
  if (failed) return "Its image didn't load, so it's shown without it";
  if (post.plan.linkedin?.image === "other") return "It went out with another image, not shown";
  if (post.plan.linkedin?.image === "none") return "It went out as text only";
  if (post.state === "make" || post.state === "blocked") return "No image yet, so it's shown as text only";
  if (!shown && post.state !== "none") return "Its image isn't here, so it's shown as text only";
  return null;
}

function QueueItem({
  post,
  today,
  files,
  authors,
  faceOf,
}: {
  post: Post;
  today: Date;
  files: Set<string>;
  authors: Record<string, AuthorProfile>;
  faceOf: (author: string) => string | null;
}) {
  const [failed, setFailed] = useState(false);
  const image = imageOf(post, files);
  const author = authorOf(post.author, authors);
  const note = imageNote(post, !!image, failed);
  const state = STATES.find((s) => s.id === post.state)!;

  return (
    <li className="space-y-1.5">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 px-4 text-xs text-black/60 sm:px-0">
        <span className="font-semibold text-black/90" title={post.scheduled}>
          {post.when ? dateLabel(post, today) : post.scheduled || "No date"}
        </span>
        <span>
          {post.sheet.name} {cellOf(post)}
        </span>
        <span title={state.hint}>{state.label}</span>
        {note && <span className="text-black/50">· {note}</span>}
        <span className="ml-auto flex items-center gap-3">
          {post.plan.linkedin && (
            <a href={post.plan.linkedin.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#0a66c2] hover:underline">
              <LinkedinLogo size={13} weight="fill" /> On LinkedIn
            </a>
          )}
          <Link to={`/social-media-post?post=${encodeURIComponent(post.key)}`} className="inline-flex items-center gap-1 font-semibold text-black/60 hover:text-black/90 hover:underline">
            <ArrowSquareOut size={13} weight="bold" /> Social Posts
          </Link>
        </span>
      </p>
      <LinkedInPost
        name={author?.name ?? post.author}
        headline={author?.headline ?? ""}
        profile={author ? `https://www.linkedin.com/in/${author.handle}/` : null}
        avatar={author?.photo ? fileUrl(author.photo, { w: 144 }) : faceOf(post.author)}
        age={ageLabel(post, today)}
        text={post.draft}
        image={failed ? null : (image?.src ?? null)}
        onImageError={() => setFailed(true)}
      />
    </li>
  );
}

/**
 * The ghostwriting queues as they'll look on LinkedIn: every post in the writers' sheets (the same data as Social
 * Posts, so dev server only), as a post in the light feed, in the order they go out. The filters are in the URL:
 * `author writer week`.
 */
export default function App() {
  const [params, setParams] = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { data, error } = useSocialPosts();
  const faceOf = useFaces();

  const today = startOfDay(new Date());
  const posts = useMemo(() => (data ? buildPosts(data, today) : []), [data, today.getTime()]);
  const files = useMemo(() => new Set(data?.files ?? []), [data]);

  if (error && !data) return <p className="p-8 text-sm text-text-dim">Couldn't read the queue: {error}</p>;
  if (!data) return null;
  if (!data.writers.length) {
    return (
      <p className="max-w-xl p-8 text-sm leading-relaxed text-text-dim">
        No sheets set up on this machine. See <code className="font-mono">docs/plans/social-media-post.md</code>.
      </p>
    );
  }

  const set = (key: string, value: string | null) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        if (value === null) p.delete(key);
        else p.set(key, value);
        return p;
      },
      { replace: true },
    );
  const shown = posts.filter((p) => FILTERS.every((f) => !params.get(f.key) || f.of(p) === params.get(f.key)));
  const groups = queueGroups(shown, today);
  const noProfile = [...new Set(posts.map((p) => p.author))].filter((a) => !authorOf(a, data.authors ?? {}));

  const filters = (
    <div className="space-y-6 p-4">
      <section className="space-y-2.5">
        {FILTERS.map((f) => {
          const values = [...new Set(posts.map(f.of))].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
          return (
            <label key={f.key} className="block space-y-1">
              <span className="block text-xs text-text-dim">{f.label}</span>
              <select
                value={params.get(f.key) ?? "*"}
                onChange={(e) => set(f.key, e.target.value === "*" ? null : e.target.value)}
                className={sidebarInputClass}
              >
                <option value="*">All</option>
                {values.map((v) => (
                  <option key={v} value={v}>
                    {v || "Not set"} ({posts.filter((p) => f.of(p) === v).length})
                  </option>
                ))}
              </select>
            </label>
          );
        })}
      </section>
      <section className="space-y-2">
        <h3 className={sidebarHeadingClass}>In this view</h3>
        {groups.map((g) => (
          <a key={g.id} href={`#${g.id}`} className="flex justify-between text-sm text-text-mid hover:text-brand-light">
            {g.label} <span className="text-text-dim">{g.posts.length}</span>
          </a>
        ))}
      </section>
      <p className="text-xs leading-relaxed text-text-dim">
        Each post as it'll look in a LinkedIn feed once it's out. A post without its image yet is shown as text only.
        Names, headlines and photos come from <code className="font-mono">output/social/authors.json</code>
        {noProfile.length > 0 && <>, which has nothing for {noProfile.join(", ")}</>}.
      </p>
    </div>
  );

  return (
    <SidebarLayout
      sidebar={<SidebarColumn toolName="Content Queue">{filters}</SidebarColumn>}
      drawerTitle="Content Queue"
      drawerContent={filters}
      drawerOpen={drawerOpen}
      onDrawerOpenChange={setDrawerOpen}
      editLabel="Filter"
      editFullWidth
    >
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-[#f4f2ee]">
        <div className="mx-auto w-full max-w-[555px] space-y-8 py-6 sm:py-8">
          {groups.length === 0 && <p className="py-16 text-center text-sm text-black/60">No post matches these filters.</p>}
          {groups.map((g) => (
            <section key={g.id} id={g.id} className="space-y-3">
              <h2 className="px-4 text-sm font-semibold text-black/90 sm:px-0">
                {g.label} <span className="font-normal text-black/60">· {g.posts.length}</span>
              </h2>
              <ul className="space-y-6">
                {g.posts.map((p) => (
                  <QueueItem key={p.key} post={p} today={today} files={files} authors={data.authors ?? {}} faceOf={faceOf} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </SidebarLayout>
  );
}
