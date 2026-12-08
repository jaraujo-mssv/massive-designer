import { useRef, useState } from "react";
import { ArrowSquareOut, MagnifyingGlass, UploadSimple } from "@phosphor-icons/react";
import { sidebarButtonClass, sidebarHeadingClass, sidebarInputClass, SidebarWarning } from "@/shared/components/SidebarLayout";
import type { LinkedInPost, SocialPosts } from "../../types";
import { LINKEDIN_IMAGE, METHODS, type Post } from "../state";

export const FILTER_KEYS = ["author", "writer", "week", "tier", "method", "linkedin"] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];

const LABELS: Record<FilterKey, string> = {
  author: "Author",
  writer: "Writer",
  week: "Week",
  tier: "Tier",
  method: "How it's made",
  linkedin: "On LinkedIn",
};

export const filterValue = (post: Post, key: FilterKey) => {
  if (key === "writer") return post.sheet.name;
  if (key === "method") return post.plan.method ?? "";
  if (key === "linkedin") return post.plan.linkedin?.image ?? "";
  return post[key];
};

const label = (key: FilterKey, value: string) =>
  key === "linkedin"
    ? (LINKEDIN_IMAGE[value as LinkedInPost["image"]]?.label ?? "Not found")
    : (key === "method" ? METHODS.find((m) => m.id === value)?.label : value) || "Not set";

const DAY = 24 * 60 * 60 * 1000;

function Select({
  filter,
  posts,
  value,
  onChange,
}: {
  filter: FilterKey;
  posts: Post[];
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  const values = [...new Set(posts.map((p) => filterValue(p, filter)))].sort((a, b) =>
    a.localeCompare(b, "en", { numeric: true }),
  );
  return (
    <label className="block space-y-1">
      <span className="block text-xs text-text-dim">{LABELS[filter]}</span>
      <select
        value={value ?? "*"}
        onChange={(e) => onChange(e.target.value === "*" ? null : e.target.value)}
        className={sidebarInputClass}
      >
        <option value="*">All</option>
        {values.map((v) => (
          <option key={v} value={v}>
            {label(filter, v)} ({posts.filter((p) => filterValue(p, filter) === v).length})
          </option>
        ))}
      </select>
    </label>
  );
}

/** The sidebar: search, filters, and the snapshots. */
export function Filters({
  data,
  posts,
  orphans,
  values,
  query,
  onChange,
  onImport,
}: {
  data: SocialPosts;
  posts: Post[];
  /** Plan entries whose post isn't in the snapshots any more. */
  orphans: string[];
  values: Record<FilterKey, string | null>;
  query: string;
  onChange: (next: Record<string, string | null>) => void;
  onImport: (file: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const stale = data.writers.filter((w) => !w.takenAt || Date.now() - w.takenAt > DAY);
  const active = FILTER_KEYS.some((k) => values[k] !== null) || query;

  return (
    <div className="space-y-6 p-4">
      <section className="space-y-3">
        <div className="relative">
          <MagnifyingGlass size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dim" />
          <input
            value={query}
            onChange={(e) => onChange({ q: e.target.value || null })}
            placeholder="Search drafts and notes"
            aria-label="Search drafts and notes"
            className={`${sidebarInputClass} pl-9`}
          />
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
          {FILTER_KEYS.map((k) => (
            <Select key={k} filter={k} posts={posts} value={values[k]} onChange={(v) => onChange({ [k]: v })} />
          ))}
        </div>
        {active && (
          <button
            onClick={() => onChange({ q: null, ...Object.fromEntries(FILTER_KEYS.map((k) => [k, null])) })}
            className="text-xs font-semibold text-brand-light hover:underline"
          >
            Clear filters
          </button>
        )}
      </section>

      <section className="space-y-2.5">
        <h3 className={sidebarHeadingClass}>Sheets</h3>
        {data.writers.map((w) => (
          <div key={w.id} className="flex items-center gap-2 text-sm">
            <span className="min-w-0 flex-1">
              <span className="block text-text-primary">
                {w.name} <span className="text-text-dim">· {w.rows.length} posts</span>
              </span>
              <span className="block text-xs text-text-dim">
                {w.takenAt
                  ? `Snapshot of ${new Date(w.takenAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`
                  : "No snapshot yet"}
              </span>
            </span>
            <a
              href={`https://docs.google.com/spreadsheets/d/${w.sheetId}/edit?gid=${w.gid}`}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open ${w.name}'s sheet`}
              title="Open the sheet"
              className="p-1.5 text-text-dim hover:text-brand-light"
            >
              <ArrowSquareOut size={16} />
            </a>
          </div>
        ))}
        <button
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            [...e.dataTransfer.files].forEach(onImport);
          }}
          className={`${sidebarButtonClass} ${over ? "border-brand text-brand-light" : ""}`}
        >
          <UploadSimple size={16} weight="bold" />
          Import a sheet's CSV
        </button>
        <input
          ref={input}
          type="file"
          accept=".csv,text/csv"
          multiple
          aria-label="Sheet CSV"
          className="hidden"
          onChange={(e) => {
            [...(e.target.files ?? [])].forEach(onImport);
            e.target.value = "";
          }}
        />
        <p className="text-xs leading-relaxed text-text-dim">
          In the sheet: File, Download, Comma-separated values. It replaces that writer's snapshot and keeps the plan.
        </p>
      </section>

      {(stale.length > 0 || orphans.length > 0) && (
        <section className="space-y-2">
          {stale.length > 0 && (
            <SidebarWarning>
              {stale.map((w) => w.name).join(", ")}: the snapshot is more than a day old. Import a new one.
            </SidebarWarning>
          )}
          {orphans.length > 0 && (
            <SidebarWarning>
              <p>The plan has images for posts that aren't in the sheets any more:</p>
              <ul className="list-disc pl-4">
                {orphans.map((k) => (
                  <li key={k} className="break-words">
                    {k.split("/").join(" · ")}
                  </li>
                ))}
              </ul>
            </SidebarWarning>
          )}
        </section>
      )}
    </div>
  );
}
