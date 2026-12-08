import { ImageSquare } from "@phosphor-icons/react";
import { dateLabel, groupPosts, METHODS, thumbOf, type ImageState, type Post } from "../state";
import { Face, FlagPills, LinkedInPill, StatePill, Tier } from "./pills";

/** What an empty thumbnail says. */
const EMPTY: Record<ImageState, string> = {
  make: "No image yet",
  blocked: "No image yet",
  upload: "No image yet",
  link: "On Drive",
  linked: "On Drive",
  posted: "No image here",
  none: "No image needed",
};

export function PostList({
  posts,
  selected,
  today,
  faceOf,
  onSelect,
}: {
  posts: Post[];
  selected: string | null;
  today: Date;
  faceOf: (author: string) => string | null;
  onSelect: (key: string) => void;
}) {
  const groups = groupPosts([...posts], today);
  if (!groups.length) {
    return <p className="py-16 text-center text-sm text-text-dim">No post matches these filters.</p>;
  }
  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <section key={g.id}>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-text-dim">
            {g.label} <span className="font-normal">{g.posts.length}</span>
          </h2>
          <ul className="space-y-1.5">
            {g.posts.map((p) => {
              const thumb = thumbOf(p, 400);
              return (
                <li key={p.key}>
                  <button
                    onClick={() => onSelect(p.key)}
                    aria-current={p.key === selected}
                    className={`flex w-full items-start gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                      p.key === selected
                        ? "border-brand bg-surface-2"
                        : "border-border-subtle bg-surface hover:border-brand/50"
                    }`}
                  >
                    <span className="flex h-[150px] w-[120px] shrink-0 flex-col items-center justify-center gap-1.5 overflow-hidden rounded-lg bg-surface-2 md:h-[250px] md:w-[200px]">
                      {thumb ? (
                        <img src={thumb} alt="" loading="lazy" className="h-full w-full object-contain" />
                      ) : (
                        <>
                          <ImageSquare size={28} className="text-text-dim" />
                          <span className="text-xs text-text-dim">
                            {p.state === "posted" && (p.plan.drive || /^https?:/.test(p.asset)) ? "On Drive" : EMPTY[p.state]}
                          </span>
                        </>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-3 text-sm font-semibold leading-snug text-text-primary">{p.hook}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-text-dim">
                        <span className="inline-flex items-center gap-1.5 text-text-mid">
                          <Face src={faceOf(p.author)} name={p.author} size={20} />
                          {p.author}
                        </span>
                        <span>
                          {p.sheet.name} {p.row}
                        </span>
                        <span>{p.week.replace(/\s*\(.*\)/, "") || "No week"}</span>
                        <Tier tier={p.tier} />
                        {p.plan.method && p.plan.method !== "none" && (
                          <span>{METHODS.find((m) => m.id === p.plan.method)?.label}</span>
                        )}
                      </span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <StatePill state={p.state} />
                        {p.plan.linkedin && <LinkedInPill linkedin={p.plan.linkedin} />}
                        <FlagPills post={p} />
                        <span className="ml-auto whitespace-nowrap text-xs text-text-mid" title={p.scheduled}>
                          {p.when ? dateLabel(p, today) : ""}
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
