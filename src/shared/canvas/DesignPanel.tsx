import { useId } from "react";
import { Moon, Sun, type Icon } from "@phosphor-icons/react";
import { Label } from "@/shared/components/ui/label";
import { Switch } from "@/shared/components/ui/switch";
import { ThemePicker, ThemePreviewProps } from "./ThemePicker";
import { canvasThemeOf, getCanvasTheme, type CanvasAppearance, type CanvasThemeId } from "./themes";

export interface SizeOption<T extends string> {
  id: T;
  label: string;
  width: number;
  height: number;
  icon?: Icon;
}

interface DesignPanelProps<T extends string> {
  sizes: SizeOption<T>[];
  size: T;
  onSizeChange: (size: T) => void;
  theme: CanvasThemeId;
  onThemeChange: (theme: CanvasThemeId) => void;
  /** The tool's mini canvas for the theme cards (see ThemePicker). */
  themePreview?: React.ComponentType<ThemePreviewProps>;
  showPresentedBy: boolean;
  onShowPresentedByChange: (show: boolean) => void;
  /** Tool-specific controls right under Theme (e.g. Top List's Layout). */
  afterTheme?: React.ReactNode;
  children?: React.ReactNode;
}

/** A row of mutually exclusive buttons (Size, Theme…). */
export function Segmented<V extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: V; label: string; hint?: string; icon?: Icon }[];
  value: V;
  onChange: (value: V) => void;
}) {
  return (
    <div className="flex bg-surface-2 rounded-lg border border-border-subtle overflow-hidden">
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={`flex-1 flex flex-col items-center px-3 py-1.5 text-xs font-medium transition-colors ${
            value === o.id ? "bg-brand text-white" : "text-text-dim hover:text-text-primary"
          }`}
        >
          <span className="flex items-center gap-1.5">
            {o.icon && <o.icon size={14} weight="fill" />}
            {o.label}
          </span>
          {o.hint && <span className="text-[10px] font-mono opacity-70">{o.hint}</span>}
        </button>
      ))}
    </div>
  );
}

/** The one place a canvas tool's design is edited: size, theme and its appearance, Presented by. */
export function DesignPanel<T extends string>({
  sizes,
  size,
  onSizeChange,
  theme,
  onThemeChange,
  themePreview,
  showPresentedBy,
  onShowPresentedByChange,
  afterTheme,
  children,
}: DesignPanelProps<T>) {
  const themeLabelId = useId();
  const { family, appearance } = getCanvasTheme(theme);
  return (
    <div className="p-4 space-y-4 border-b border-border-subtle">
      <div className="space-y-2">
        <Label className="text-xs font-medium text-text-dim uppercase tracking-wide">Size</Label>
        <Segmented
          options={sizes.map((s) => ({ ...s, hint: `${s.width}×${s.height}` }))}
          value={size}
          onChange={onSizeChange}
        />
      </div>

      <div className="space-y-2">
        <Label id={themeLabelId} className="text-xs font-medium text-text-dim uppercase tracking-wide">
          Theme
        </Label>
        <ThemePicker value={theme} onChange={onThemeChange} Preview={themePreview} labelledBy={themeLabelId} />
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-medium text-text-dim uppercase tracking-wide">Appearance</Label>
        <Segmented<CanvasAppearance>
          options={[
            { id: "light", label: "Light", icon: Sun },
            { id: "dark", label: "Dark", icon: Moon },
          ]}
          value={appearance}
          onChange={(a) => onThemeChange(canvasThemeOf(family, a))}
        />
      </div>

      {afterTheme}

      <div className="flex items-center justify-between p-3 bg-surface-2 rounded-lg border border-border-subtle">
        <Label className="text-sm text-text-primary">Show Presented By Logo</Label>
        <Switch checked={showPresentedBy} onCheckedChange={onShowPresentedByChange} />
      </div>

      {children}
    </div>
  );
}
