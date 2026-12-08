import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { CopySimple } from "@phosphor-icons/react";
import { Toaster } from "sonner";
import { SidebarColumn, SidebarLayout } from "@/shared/components/SidebarLayout";
import { useIsMobile } from "@/shared/components/ui/use-mobile";
import { Counts } from "./components/Counts";
import { FILTER_KEYS, Filters, filterValue, type FilterKey } from "./components/Filters";
import { copy, PostPanel } from "./components/PostPanel";
import { PostList } from "./components/PostList";
import { useFaces } from "./hooks/useFaces";
import { useSocialPosts } from "./hooks/useSocialPosts";
import { buildPosts, cellOf, startOfDay, STATES, type ImageState } from "./state";

/**
 * The ghostwriting queues' images: every post in the writers' sheets, and where its image stands. Dev server only, on
 * local snapshots of the private sheets (see dev-api.ts). The sheet's Status is ignored: the only question is whether a
 * post has its image, and once it's live on LinkedIn (plan.linkedin), whether it went out with ours. The view is in the
 * URL: `state q author writer week tier method linkedin`, and `post=<key>` for the open one.
 */
export default function App() {
  const [params, setParams] = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isMobile = useIsMobile();
  const { data, error, save, importSheet } = useSocialPosts();
  const faceOf = useFaces();

  const today = startOfDay(new Date());
  const posts = useMemo(() => (data ? buildPosts(data, today) : []), [data, today.getTime()]);

  const update = (next: Record<string, string | null>) => {
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(next)) {
          if (v === null) p.delete(k);
          else p.set(k, v);
        }
        return p;
      },
      { replace: true },
    );
  };

  if (error && !data) return <p className="p-8 text-sm text-text-dim">Couldn't read the queue: {error}</p>;
  if (!data) return null;
  if (!data.writers.length) {
    return (
      <p className="max-w-xl p-8 text-sm leading-relaxed text-text-dim">
        No sheets set up on this machine. See <code className="font-mono">docs/plans/social-media-post.md</code>.
      </p>
    );
  }

  const query = params.get("q") ?? "";
  const values = Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k)])) as Record<FilterKey, string | null>;
  const state = STATES.find((s) => s.id === params.get("state"))?.id ?? null;

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matching = posts.filter(
    (p) =>
      FILTER_KEYS.every((k) => values[k] === null || filterValue(p, k) === values[k]) &&
      words.every((w) =>
        `${p.draft} ${p.media} ${p.reviewerNotes} ${p.authorNotes} ${p.author} ${p.plan.concept ?? ""}`
          .toLowerCase()
          .includes(w),
      ),
  );
  const shown = state ? matching.filter((p) => p.state === state) : matching;
  const selected = posts.find((p) => p.key === params.get("post")) ?? null;

  const keys = new Set(posts.map((p) => p.key));
  const orphans = Object.entries(data.plan)
    .filter(([k, p]) => !keys.has(k) && p.method !== "none")
    .map(([k]) => k);

  const filters = (
    <Filters
      data={data}
      posts={posts}
      orphans={orphans}
      values={values}
      query={query}
      onChange={update}
      onImport={importSheet}
    />
  );
  const toLink = shown.filter((p) => p.state === "link");
  const linkList = () =>
    toLink.map((p) => `${p.sheet.name}\t${cellOf(p)}\t${p.author}\t${p.plan.drive}`).join("\n");

  const panel = selected && (
    <PostPanel
      key={selected.key}
      post={selected}
      today={today}
      faceOf={faceOf}
      isMobile={isMobile}
      onClose={() => update({ post: null })}
      onSave={save}
    />
  );

  return (
    <>
      <Toaster position="top-center" richColors />
      <SidebarLayout
        sidebar={<SidebarColumn toolName="Social Posts">{filters}</SidebarColumn>}
        drawerTitle="Social Posts"
        drawerContent={filters}
        drawerOpen={drawerOpen}
        onDrawerOpenChange={setDrawerOpen}
        editLabel="Filter"
        editFullWidth
      >
        <div className="flex min-h-0 min-w-0 flex-1">
          {isMobile && panel ? (
            <div className="min-h-0 flex-1 overflow-y-auto bg-surface">{panel}</div>
          ) : (
            <div className="min-h-0 min-w-0 flex-1 space-y-5 overflow-y-auto p-4 md:p-6">
              <Counts posts={matching} state={state} onState={(s: ImageState | null) => update({ state: s })} />
              {toLink.length > 0 && (
                <button
                  onClick={() => copy(linkList(), `${toLink.length} links`)}
                  className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs font-semibold text-text-primary transition-colors hover:border-brand hover:text-brand-light"
                >
                  <CopySimple size={14} weight="bold" />
                  Copy the {toLink.length} links ready to paste, with their cells
                </button>
              )}
              <PostList
                posts={shown}
                selected={selected?.key ?? null}
                today={today}
                faceOf={faceOf}
                onSelect={(key) => update({ post: key })}
              />
            </div>
          )}
          {!isMobile && panel}
        </div>
      </SidebarLayout>
    </>
  );
}
