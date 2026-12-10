import { useState } from "react";
import { InitialsLogo } from "@/shared/canvas/logos/InitialsLogo";
import { useResolvedLogo } from "@/shared/canvas/logos/resolve";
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
  /** The company's logo and website, drawn only when the layout has room for logos (`layout.logoSize`). */
  logoUrl: string;
  website?: string;
  /** Value text: formatted or as written, or null for none. */
  value: string | null;
  /** Click-to-edit; gets the row to anchor the popover on. */
  onClick?: (el: HTMLElement) => void;
}

/**
 * A company in the Minimal List: the rank in the accent, right-aligned in the
 * gutter, then the name, and the value at the right in dim text. The name and
 * number share a baseline. With logos switched on, the logo sits between the
 * rank and the name; otherwise none is looked up.
 */
export function MinimalListRow({ rect, layout: m, nameSize, rank, name, logoUrl, website, value, onClick }: MinimalListRowProps) {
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
        {m.logoSize > 0 && (
          <MinimalLogo name={name} logoUrl={logoUrl} website={website} size={m.logoSize} gap={m.logoGap} />
        )}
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

/** The row's logo, centred on the name's line; initials while there's no logo that draws. */
function MinimalLogo({ name, logoUrl, website, size, gap }: { name: string; logoUrl: string; website?: string; size: number; gap: number }) {
  const resolved = useResolvedLogo(logoUrl, website);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = resolved && resolved !== failedSrc ? resolved : null;
  const slot: React.CSSProperties = { flexShrink: 0, alignSelf: "center", width: size, height: size, marginRight: gap };
  return src ? (
    <img
      src={src}
      alt={name}
      onError={() => setFailedSrc(src)}
      style={{ ...slot, objectFit: "contain", borderRadius: size * 0.15 }}
    />
  ) : (
    // A bit smaller than the slot, as real logos carry padding (as ListRow).
    <div style={{ ...slot, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <InitialsLogo name={name} size={size * 0.85} />
    </div>
  );
}
