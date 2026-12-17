import { useEffect, useMemo, useRef, useState } from "react";
import { CheckSquare } from "@phosphor-icons/react";
import { Check, ChevronDown, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { SECONDARY_BUTTON } from "../constants";
import { downloadImages } from "../download";
import { hasEdits } from "../hooks/useFieldValues";
import { FORMAT_LABEL, filterProjects, groupProjects, inPool, isFiltered, useCollapsed, useLibraryView } from "../library";
import type { ImageCategory, ImageProject } from "../types";
import { LibraryFilters } from "./LibraryFilters";
import { StatusBadge, Thumb } from "./ProjectThumb";
import { SelectionBar } from "./SelectionBar";

interface GalleryProps {
  projects: ImageProject[];
  categories: ImageCategory[];
  onOpen: (id: string) => void;
  /** Beside the page title (Use with AI). */
  action?: React.ReactNode;
}

/** Planned images have nothing to download yet. */
const selectable = (p: ImageProject) => !!p.path;

const badgeClass = "px-1.5 py-px rounded border text-[10px] font-mono uppercase tracking-wider";

/**
 * The Images home page (/images with no image picked): every image as a thumbnail, with the Library's search and
 * filters across the top. The view lives in the URL, shared with the editor's Library sidebar.
 *
 * Select (or the checkbox on a thumbnail) turns clicks into picks, and the bar along the bottom downloads them all.
 * The picks stay while the search and filters change, so a selection can come from several views.
 */
export function Gallery({ projects, categories, onOpen, action }: GalleryProps) {
  const { view, set, reset } = useLibraryView();
  const [collapsed, toggleCollapsed] = useCollapsed();

  const pool = useMemo(() => projects.filter((p) => inPool(p, view)), [projects, view]);
  const visible = useMemo(() => filterProjects(projects, view, categories), [projects, categories, view]);
  const groups = useMemo(
    () => groupProjects(visible, view.group, view.sort, categories, projects),
    [visible, view.group, view.sort, categories, projects],
  );
  // A search shows every match, whatever was collapsed.
  const isOpen = (key: string) => !!view.query || !collapsed.has(`${view.group}:${key}`);

  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [done, setDone] = useState<number | null>(null);
  const lastPick = useRef<string | null>(null);
  const running = useRef<AbortController | null>(null);
  const busy = done !== null;

  const chosen = projects.filter((p) => selected.has(p.id));
  const offered = visible.filter(selectable);
  const allSelected = offered.length > 0 && offered.every((p) => selected.has(p.id));
  const edited = useMemo(() => projects.filter((p) => selected.has(p.id) && hasEdits(p)).length, [projects, selected]);
  const elsewhere = chosen.filter((p) => !visible.includes(p)).length;

  const stopSelecting = () => {
    setSelecting(false);
    setSelected(new Set());
    lastPick.current = null;
  };

  /** Picks an image or drops it; with Shift, picks everything from the last one to it, as they're shown. */
  const pick = (p: ImageProject, range: boolean) => {
    if (busy || !selectable(p)) return;
    const shown = groups.filter((g) => isOpen(g.key)).flatMap((g) => g.blocks.flatMap((b) => b.items));
    const from = range ? shown.findIndex((s) => s.id === lastPick.current) : -1;
    const to = shown.indexOf(p);
    const next = new Set(selected);
    if (from >= 0) for (const s of shown.slice(Math.min(from, to), Math.max(from, to) + 1).filter(selectable)) next.add(s.id);
    else if (!next.delete(p.id)) next.add(p.id);
    lastPick.current = p.id;
    setSelecting(true);
    setSelected(next);
  };

  const toggleAll = () => {
    const next = new Set(selected);
    for (const p of offered) allSelected ? next.delete(p.id) : next.add(p.id);
    setSelected(next);
  };

  const download = async () => {
    const run = new AbortController();
    running.current = run;
    setDone(0);
    try {
      const failed = await downloadImages(chosen, { signal: run.signal, onProgress: setDone });
      if (failed.length) {
        // Only the ones that failed stay selected, so Download tries them again.
        setSelected(new Set(failed.map((p) => p.id)));
        toast.error(`${failed.length} of ${chosen.length} didn't export: ${failed.map((p) => p.title).join(", ")}. Still selected, to try again.`);
      } else {
        stopSelecting();
        toast.success(chosen.length === 1 ? "Downloaded 1 image." : `Downloaded ${chosen.length} images in a ZIP.`);
      }
    } catch (err) {
      if (!run.signal.aborted) toast.error(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setDone(null);
    }
  };

  // Leaving the gallery stops a download that's still running.
  useEffect(() => () => running.current?.abort(), []);

  // Esc stops selecting, unless it's for the search box or a download is running.
  useEffect(() => {
    if (!selecting || busy) return;
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement;
      if (e.key === "Escape" && !typing) stopSelecting();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selecting, busy]);

  const categoryLabel = (id: string | null) => categories.find((c) => c.id === id)?.label ?? "";

  /** On the thumbnail's corner: on hover until something's selected, then always. Phones start from Select. */
  const checkbox = (p: ImageProject, position: string) =>
    selectable(p) && (
      <button
        role="checkbox"
        aria-checked={selected.has(p.id)}
        aria-label={`Select ${p.title}`}
        onClick={(e) => pick(p, e.shiftKey)}
        className={`absolute ${position} p-2 ${
          selecting ? "" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:hidden"
        }`}
      >
        <span
          className={`flex items-center justify-center w-5 h-5 rounded-[5px] border ${
            selected.has(p.id) ? "bg-brand border-brand text-white" : "bg-black/60 border-white/60 text-transparent hover:border-white"
          }`}
        >
          <Check className="w-3.5 h-3.5" strokeWidth={3} />
        </span>
      </button>
    );

  /** What a click on an image does: open it, or pick it while selecting. */
  const clickProps = (p: ImageProject) => ({
    onClick: (e: React.MouseEvent) => (selecting ? pick(p, e.shiftKey) : onOpen(p.id)),
    disabled: selecting && !selectable(p),
  });

  const card = (p: ImageProject) => (
    <div key={p.id} className="group relative min-w-0">
      <button {...clickProps(p)} className="w-full text-left flex flex-col gap-2 min-w-0 disabled:opacity-50">
        {/* A square frame with the image whole inside it, so every format lines up in tidy rows. */}
        <span
          className={`relative block aspect-square rounded-xl bg-surface border transition-colors group-hover:bg-surface-2 ${
              selected.has(p.id) ? "border-brand ring-1 ring-brand" : "border-border-subtle group-hover:border-brand/60"
            }`}
          >
          <span className="absolute inset-4 flex items-center justify-center">
            <Thumb p={p} className={`${p.width >= p.height ? "w-full" : "h-full"} shadow-lg`} />
          </span>
        </span>
        <span className="px-0.5 space-y-1">
          <span className="block text-sm text-text-primary leading-snug line-clamp-2 group-hover:text-brand-light">{p.title}</span>
          <span className="flex items-center gap-1.5 text-[11px] text-text-dim font-mono">
            <span className="truncate">{p.formats ? p.formats.map((f) => FORMAT_LABEL[f]).join(" + ") : `${p.width}×${p.height}`}</span>
            {p.group === "templates" && <span className={`${badgeClass} shrink-0 text-brand-light border-brand/40`}>Template</span>}
            <StatusBadge status={p.status} />
          </span>
        </span>
      </button>
      {checkbox(p, "top-1 left-1")}
    </div>
  );

  const row = (p: ImageProject) => (
    <div key={p.id} className="group relative">
      <button
        {...clickProps(p)}
        className={`w-full text-left flex items-center gap-4 px-3 py-2 rounded-lg hover:bg-surface transition-colors disabled:opacity-50 ${
          selected.has(p.id) ? "bg-surface ring-1 ring-brand" : ""
        }`}
      >
        <span className="w-20 h-16 shrink-0 flex items-center justify-center">
          <Thumb p={p} className={`${p.width >= p.height ? "w-full" : "h-full"} max-w-full max-h-full`} />
        </span>
        <span className="flex-1 min-w-0">
          <span className="flex items-center gap-2">
            <span className="text-sm text-text-primary truncate group-hover:text-brand-light">{p.title}</span>
            {p.group === "templates" && <span className={`${badgeClass} shrink-0 text-brand-light border-brand/40`}>Template</span>}
          </span>
          {p.description && <span className="block text-xs text-text-dim truncate">{p.description}</span>}
        </span>
        <span className="hidden md:block w-40 shrink-0 text-[11px] text-text-dim font-mono truncate">{categoryLabel(p.category)}</span>
        <span className="hidden sm:block w-28 shrink-0 text-[11px] text-text-dim font-mono">
          {p.formats ? p.formats.map((f) => FORMAT_LABEL[f]).join(" + ") : `${p.width}×${p.height}`}
        </span>
        <span className="w-16 shrink-0 flex justify-end">
          <StatusBadge status={p.status} />
        </span>
      </button>
      {checkbox(p, "top-1 left-1")}
    </div>
  );

  return (
    <div className={`h-full overflow-y-auto bg-bg flex flex-col ${selecting ? "select-none" : ""}`}>
      <div className="sm:sticky sm:top-0 z-10 bg-bg border-b border-border-subtle px-4 md:px-8 pt-5 pb-4 space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-xl md:text-2xl font-bold text-text-primary">Images</h1>
            <p className="text-xs text-text-dim">
              {visible.length === pool.length ? `${pool.length} images` : `${visible.length} of ${pool.length} images`} ·{" "}
              {selecting ? "pick the ones to download" : "pick one to fill in and download"}
            </p>
          </div>
          <button
            onClick={() => (selecting ? stopSelecting() : setSelecting(true))}
            disabled={busy}
            aria-pressed={selecting}
            title={selecting ? "Stop selecting (Esc)" : "Select images to download them together"}
            className={`${SECONDARY_BUTTON} shrink-0 disabled:opacity-50 aria-pressed:border-brand aria-pressed:text-brand-light`}
          >
            <CheckSquare size={16} weight="bold" />
            <span>Select</span>
          </button>
          {action}
        </div>
        <LibraryFilters projects={pool} categories={categories} view={view} set={set} variant="bar" />
      </div>

      <div className="px-4 md:px-8 py-6 space-y-8">
        {visible.length === 0 && (
          <p className="py-10 text-sm text-text-dim">
            No images match{view.query ? ` “${view.query}”` : ""}
            {isFiltered(view) ? " with these filters" : ""}.{" "}
            <button className="text-brand-light hover:underline" onClick={reset}>
              Show all
            </button>
          </p>
        )}
        {groups.map((group) => {
          const open = isOpen(group.key);
          return (
            <section key={group.key || "-"} className="space-y-3">
              {view.group !== "none" && (
                <button
                  onClick={() => toggleCollapsed(`${view.group}:${group.key}`)}
                  aria-expanded={open}
                  className="flex items-center gap-2 text-left text-sm font-semibold text-text-primary uppercase tracking-widest hover:text-brand-light"
                >
                  {open ? <ChevronDown className="w-4 h-4 text-text-dim" /> : <ChevronRight className="w-4 h-4 text-text-dim" />}
                  {group.label}
                  <span className="text-xs font-mono font-normal text-text-dim">{group.count}</span>
                </button>
              )}
              {open &&
                group.blocks.map((block) => (
                  <div key={block.label ?? "-"} className="space-y-3">
                    {block.label && <p className="text-[11px] text-text-dim font-mono uppercase tracking-wider">{block.label}</p>}
                    {view.view === "grid" ? (
                      <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-x-4 gap-y-6">{block.items.map(card)}</div>
                    ) : (
                      <div className="space-y-0.5">{block.items.map(row)}</div>
                    )}
                  </div>
                ))}
            </section>
          );
        })}
      </div>

      {selecting && (
        <SelectionBar
          count={chosen.length}
          notes={[edited && `${edited} with your edits`, elsewhere && `${elsewhere} not in this view`].filter((n): n is string => !!n)}
          total={offered.length}
          allSelected={allSelected}
          onToggleAll={toggleAll}
          done={done}
          onDownload={download}
          onCancel={() => running.current?.abort()}
          onClose={stopSelecting}
        />
      )}
    </div>
  );
}
