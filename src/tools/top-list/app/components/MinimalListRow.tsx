import type { Rect } from "@/shared/canvas/squarify";
import {
  MINIMAL_LINE_HEIGHT,
  MINIMAL_NAME_WEIGHT,
  MINIMAL_NUMBER_WEIGHT,
  MINIMAL_VALUE_WEIGHT,
  MinimalListLayout,
} from "../utils/minimalList";

interface MinimalListRowProps {
  rect: Rect;
  layout: MinimalListLayout;
  /** This row's name size (`layout.nameSizes`). */
  nameSize: number;
  rank: number;
  name: string;
  /** Value text: formatted or as written, or null for none. */
  value: string | null;
  /** Click-to-edit; gets the row to anchor the popover on. */
  onClick?: (el: HTMLElement) => void;
}

/**
 * A company in the Minimal List: the rank in the accent, right-aligned in the
 * gutter, then the name, and the value at the right in dim text. Text only: no
 * logo, so none is looked up. The name and number share a baseline.
 */
export function MinimalListRow({ rect, layout: m, nameSize, rank, name, value, onClick }: MinimalListRowProps) {
  return (
    <div
      title={name}
      className={onClick ? "canvas-editable" : undefined}
      onClick={onClick && ((e) => onClick(e.currentTarget))}
      style={{
        position: "absolute",
        left: rect.x,
        top: rect.y,
        width: rect.w,
        height: rect.h,
        display: "flex",
        alignItems: "center",
        fontFamily: "Outfit, sans-serif",
        lineHeight: MINIMAL_LINE_HEIGHT,
        whiteSpace: "nowrap",
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", width: "100%", minWidth: 0 }}>
        <span
          style={{
            flexShrink: 0,
            width: m.gutter - m.numberGap,
            marginRight: m.numberGap,
            textAlign: "right",
            fontSize: m.nameSize,
            fontWeight: MINIMAL_NUMBER_WEIGHT,
            color: "var(--canvas-red)",
          }}
        >
          {rank}
        </span>
        <span
          style={{
            flex: 1,
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            fontSize: nameSize,
            fontWeight: MINIMAL_NAME_WEIGHT,
            color: "var(--canvas-text)",
          }}
        >
          {name}
        </span>
        {m.valueRoom > 0 && (
          <span
            style={{
              flexShrink: 0,
              width: m.valueRoom,
              marginLeft: m.valueGap,
              textAlign: "right",
              fontSize: m.valueSize,
              fontWeight: MINIMAL_VALUE_WEIGHT,
              color: "var(--canvas-text-dim)",
            }}
          >
            {value}
          </span>
        )}
      </div>
    </div>
  );
}
