import { STATES, type ImageState, type Post } from "../state";
import { STATE_STYLE } from "./pills";

/** How many posts are at each step. A click filters the list to it, another shows them all. */
export function Counts({
  posts,
  state,
  onState,
}: {
  posts: Post[];
  state: ImageState | null;
  onState: (state: ImageState | null) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
      {STATES.map(({ id, label, hint }) => {
        const { icon: Icon, text } = STATE_STYLE[id];
        const on = state === id;
        return (
          <button
            key={id}
            onClick={() => onState(on ? null : id)}
            aria-pressed={on}
            title={hint}
            className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
              on ? "border-brand bg-surface-2" : "border-border-subtle bg-surface hover:border-brand/50"
            }`}
          >
            <span className="block text-2xl font-bold leading-tight text-text-primary">
              {posts.filter((p) => p.state === id).length}
            </span>
            <span className="mt-0.5 flex items-center gap-1.5 text-xs text-text-mid">
              <Icon size={13} weight="fill" className={`shrink-0 ${text}`} />
              <span className="truncate">{label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
