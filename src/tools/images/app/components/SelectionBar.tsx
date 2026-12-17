import { DownloadSimple, X } from "@phosphor-icons/react";
import { SECONDARY_BUTTON } from "../constants";

interface SelectionBarProps {
  count: number;
  /** What's worth knowing about the selection, e.g. "2 with your edits". */
  notes: string[];
  /** How many images the view has to select, and whether they all are. */
  total: number;
  allSelected: boolean;
  onToggleAll: () => void;
  /** Images rendered so far while a download runs, else null. */
  done: number | null;
  onDownload: () => void;
  onCancel: () => void;
  onClose: () => void;
}

/** Along the bottom of the gallery while selecting: how many are picked, all or none, and the download. */
export function SelectionBar({ count, notes, total, allSelected, onToggleAll, done, onDownload, onCancel, onClose }: SelectionBarProps) {
  const busy = done !== null;
  return (
    <div
      role="region"
      aria-label="Selected images"
      className="sticky bottom-0 mt-auto z-10 bg-surface border-t border-border-subtle px-4 md:px-8 pt-3"
      style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
    >
      {busy && (
        <div className="absolute inset-x-0 top-0 h-0.5 bg-surface-2">
          <div className="h-full bg-brand transition-[width]" style={{ width: `${(done / count) * 100}%` }} />
        </div>
      )}
      <div className="flex items-center gap-2 sm:gap-3">
        {!busy && (
          <button
            onClick={onClose}
            title="Stop selecting (Esc)"
            aria-label="Stop selecting"
            className="shrink-0 -ml-1.5 p-1.5 rounded-lg text-text-dim hover:text-text-primary hover:bg-surface-2 transition-colors"
          >
            <X size={18} weight="bold" />
          </button>
        )}
        <div className="flex-1 min-w-0" aria-live="polite">
          <p className="text-sm text-text-primary font-medium truncate">
            {busy ? (done < count ? `Exporting ${done + 1} of ${count}…` : "Saving…") : `${count} selected`}
          </p>
          {!busy && notes.length > 0 && <p className="text-xs text-text-dim truncate">{notes.join(" · ")}</p>}
        </div>
        {busy ? (
          <button onClick={onCancel} className={SECONDARY_BUTTON}>
            Cancel
          </button>
        ) : (
          <>
            <button onClick={onToggleAll} disabled={!total} className={`${SECONDARY_BUTTON} shrink-0 disabled:opacity-50`}>
              {allSelected ? "Deselect all" : "Select all"}
              {!allSelected && <span className="hidden sm:inline text-text-dim">{total}</span>}
            </button>
            <button
              onClick={onDownload}
              disabled={!count}
              className="shrink-0 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-brand text-white text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              <DownloadSimple size={16} weight="bold" />
              {count > 1 ? "Download ZIP" : "Download JPG"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
