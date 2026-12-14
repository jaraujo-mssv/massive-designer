import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ListNumbers, SquaresFour } from "@phosphor-icons/react";
import { Toaster, toast } from "sonner";
import { CanvasFrame } from "@/shared/canvas/CanvasFrame";
import { EditPanel } from "@/shared/canvas/edit/EditPanel";
import { EditPopover } from "@/shared/canvas/edit/EditPopover";
import { copySheetTsv, downloadSheetTsv, toSheetTsv } from "@/shared/canvas/edit/sheetExport";
import { useDiscardGuard, useEditHistory } from "@/shared/canvas/edit/useEditHistory";
import { Segmented } from "@/shared/canvas/DesignPanel";
import { ExportProgress, exportCanvasJpg } from "@/shared/canvas/exportJpg";
import { LogoSourcesProvider } from "@/shared/canvas/logos/LogoSourcesContext";
import { LowResWarning } from "@/shared/canvas/logos/LowResWarning";
import { resolvedLogoSync, useLowResLogos, whenLogosSettled } from "@/shared/canvas/logos/resolve";
import { INITIALS, logoDevTokenFrom } from "@/shared/canvas/logos/sources";
import { legibleSizes, phonePt, PRIMARY_MIN_PT } from "@/shared/canvas/legibility";
import { DataSummary, SheetSidebar } from "@/shared/canvas/SheetSidebar";
import { escapeHtml, htmlToText } from "@/shared/canvas/sheetText";
import { useRemembered } from "@/shared/canvas/remembered";
import { CANVAS_THEME_IDS, CanvasThemeId, getCanvasTheme } from "@/shared/canvas/themes";
import { VersionSwitch } from "@/shared/canvas/ToolVersion";
import { clearSheetParam, useSheetLoader } from "@/shared/canvas/useSheetLoader";
import { SidebarWarning } from "@/shared/components/SidebarLayout";
import { Label } from "@/shared/components/ui/label";
import { Switch } from "@/shared/components/ui/switch";
import { warmImageCache } from "@/shared/utils/imageDataUrl";
import { ListEditor, ListEditTarget } from "./components/ListEditor";
import { LegibilityReport, TileCanvas, valueText } from "./components/TileCanvas";
import { ThemePreview } from "./components/ThemePreview";
import { DEFAULT_SIZE, EXAMPLES, PRESETS, SIZES, TopListSizeId } from "./constants";
import { ListColumns, ONE_COLUMN_MAX, RankStyle } from "./utils/list";
import { minimalListLayout } from "./utils/minimalList";
import { Layout, ListItem, ListView, parseSheet } from "./utils/parseSheet";
import { placeholderItems } from "./utils/placeholder";

const EXPORT_AREA_ID = "top-list-export-area";
const LIST_VIEWS: readonly ListView[] = ["list", "grid"];
const LIST_COLUMNS: readonly ListColumns[] = ["auto", "one"];
const RANK_STYLES: readonly RankStyle[] = ["badge", "number", "tab", "circle"];
type LogoShow = "hide" | "show";
const LOGO_SHOWS: readonly LogoShow[] = ["hide", "show"];
const DEFAULT_TITLE = "<b>Top List</b>";
const DEFAULT_DATE = "<b>By Massive</b>";

interface LoadedSummary extends Omit<DataSummary, "headline" | "notes"> {
  layout: Layout;
}

export default function App() {
  // The list's data, as loaded and then edited on the canvas (with undo).
  const history = useEditHistory<ListItem[]>([]);
  const items = history.value;
  const confirmDiscard = useDiscardGuard(history.dirty);
  // The open click-to-edit popover: what it edits and where it's anchored.
  const [editing, setEditing] = useState<{ target: ListEditTarget; anchor: HTMLElement } | null>(null);
  const [layout, setLayout] = useState<Layout>("grid");
  // List rows or tiles; picked in the sidebar and kept across loads. Layout and
  // theme open as they were last time in this browser.
  const [view, setView] = useRemembered<ListView>("top-list.layout", "list", LIST_VIEWS);
  // The List's columns (modern themes only) and rank style, kept the same way. The
  // Classic themes keep their own rank style, Number until another is picked.
  const [columns, setColumns] = useRemembered<ListColumns>("top-list.columns", "auto", LIST_COLUMNS);
  const [rankStyle, setRankStyle] = useRemembered<RankStyle>("top-list.rank", "badge", RANK_STYLES);
  const [classicRank, setClassicRank] = useRemembered<RankStyle>("top-list.classic-rank", "number", RANK_STYLES);
  // The Minimal themes are text only unless their logos are switched on, kept the same way.
  const [minimalLogoShow, setMinimalLogoShow] = useRemembered<LogoShow>("top-list.minimal-logos", "hide", LOGO_SHOWS);
  const [symbol, setSymbol] = useState("$");
  const [title, setTitle] = useState(DEFAULT_TITLE);
  const [date, setDate] = useState(DEFAULT_DATE);
  const [size, setSize] = useState<TopListSizeId>(DEFAULT_SIZE);
  const [theme, setTheme] = useRemembered<CanvasThemeId>("top-list.theme", "light-legacy", CANVAS_THEME_IDS);
  const [showPresentedBy, setShowPresentedBy] = useState(true);
  const [summary, setSummary] = useState<LoadedSummary | null>(null);
  const [atMinimum, setAtMinimum] = useState(0);
  const [legibility, setLegibility] = useState<LegibilityReport | null>(null);
  // The empty space above the list (TileCanvas), which the header moves down onto.
  const [listTopSpace, setListTopSpace] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);

  const canvasRef = useRef<HTMLDivElement>(null);
  const { width: canvasW, height: canvasH, label: sizeLabel } = SIZES.find((s) => s.id === size)!;
  const preset = PRESETS[size];
  // The smallest text that still reads once a feed shrinks the image on a phone.
  // Memoised: TileCanvas lays out again whenever it changes.
  const legible = useMemo(() => legibleSizes(canvasW), [canvasW]);
  // Legacy themes (Classic in the picker) draw the old cards (and in List, the old columns)
  // with a centred header, and keep a wider margin.
  // Minimal themes draw a text-only numbered list, whatever the view, with the same centred
  // header and margin.
  const { legacy, minimal } = getCanvasTheme(theme);
  const minimalLogos = minimalLogoShow === "show";
  // Whether the canvas draws logos at all.
  const drawsLogos = !minimal || minimalLogos;
  const shownView: ListView = minimal ? "list" : view;
  // Drawn faded on the empty canvas: a top 10, or a hundred for Minimal's long rankings.
  const placeholder = useMemo(() => placeholderItems(minimal ? 100 : 10), [minimal]);
  // Their title fills about two lines. Classic's is always bigger than any name, value or rank
  // in the list (twice the readable name size), and at most 2.8 times that (84px at 1080 wide)
  // or a tenth of the canvas height, so Horizontal keeps its room for the list.
  // Minimal's is 1.6 times the list's names: a long ranking gets the small title, 1.5 to 2 times
  // readable (60px at 1080 wide) and at most a fifteenth of the height, as Market Map's, and
  // leaves the room to its names; a short one, whose names stop at their cap, keeps a big title,
  // up to 3.6 times (108px) or an eighth of the height. The names are taken as the list draws
  // them under the small title on one line, the most they can be, so the title stays above them.
  const titleFit = useMemo(() => {
    if (!legacy && !minimal) return undefined;
    if (!minimal) {
      const min = legible.primary * 2;
      return { min, max: Math.max(min, Math.min(legible.primary * 2.8, canvasH / 10)) };
    }
    const min = legible.primary * 1.5;
    const small = Math.max(min, Math.min(legible.primary * 2, canvasH / 15));
    const big = Math.max(small, Math.min(legible.primary * 3.6, canvasH / 8));
    // The list's box under the small title and its half-size subtitle, as CanvasFrame lays
    // them out, with "Presented by" (50px tall) above.
    const pad = preset.classicSitePadding;
    const header = small * 1.1 * 1.5 + preset.headerBottomPadding + (showPresentedBy ? 50 + preset.headerBottomPadding : 0);
    const box = { w: canvasW - pad * 2, h: canvasH - pad * 2 - header };
    const listed = items.length > 0 ? items : placeholder;
    const entries = listed.map((i) => ({ name: i.name, value: valueText(i, symbol), rank: i.rank }));
    const names = minimalListLayout(entries, box, legible, minimalLogos)?.nameSize ?? 0;
    return { min, max: Math.min(big, Math.max(small, names * 1.6)) };
  }, [legacy, minimal, legible, canvasW, canvasH, preset, showPresentedBy, items, placeholder, symbol, minimalLogos]);
  const logoUrls = useMemo(() => items.map((i) => i.logoUrl), [items]);
  const logoSources = useMemo(() => ({ logoDevToken: logoDevTokenFrom(logoUrls) }), [logoUrls]);
  const lowResLogos = useLowResLogos(items, logoSources.logoDevToken);

  // Convert logos ahead (on load and after edits), so Download JPG doesn't wait for them.
  useEffect(() => warmImageCache(logoUrls.filter((u) => u !== INITIALS)), [logoUrls]);

  const loadText = useCallback((text: string, delimiter: string | undefined, source: string) => {
    const sheet = parseSheet(text, delimiter);
    if (sheet.items.length === 0) {
      toast.error("No companies found. The sheet needs name and logo columns.");
      history.load([]);
      setSummary({ layout: sheet.layout, count: 0, skipped: sheet.skipped, duplicateNames: [] });
      return;
    }
    setEditing(null);
    history.load(sheet.items);
    setLayout(sheet.layout);
    setSymbol(sheet.symbol);
    // Sheet text goes into a contentEditable as HTML, so escape it first.
    if (sheet.title) setTitle(`<b>${escapeHtml(sheet.title)}</b>`);
    if (sheet.date) setDate(`<b>${escapeHtml(sheet.date)}</b>`);
    setSummary({
      layout: sheet.layout,
      count: sheet.items.length,
      skipped: sheet.skipped,
      duplicateNames: sheet.duplicateNames,
    });

    const skippedNote = sheet.skipped.length > 0 ? ` (${sheet.skipped.length} rows skipped)` : "";
    toast.success(`Loaded ${sheet.items.length} companies from ${source}${skippedNote}`);
    // history.load is stable.
  }, []);

  // Also loads ?e=<sheet> on open (the dashboard's "Open in editor", and old /bento-map links).
  const loadSheet = useSheetLoader(loadText);
  const loadFirstExample = () => loadSheet(EXAMPLES[0].url, EXAMPLES[0].label);

  // Loading another sheet or unloading throws edits away: ask first.
  const guardedLoadText: typeof loadText = (...args) => {
    if (confirmDiscard()) loadText(...args);
  };
  const guardedLoadSheet: typeof loadSheet = async (...args) => {
    if (confirmDiscard()) await loadSheet(...args);
  };

  const unloadList = () => {
    if (!confirmDiscard()) return;
    setEditing(null);
    history.load([]);
    setLayout("grid");
    setSummary(null);
    setAtMinimum(0);
    setTitle(DEFAULT_TITLE);
    setDate(DEFAULT_DATE);
    clearSheetParam();
  };

  const handleExportJpg = async () => {
    const element = canvasRef.current;
    if (!element) return;
    setEditing(null);
    setIsExporting(true);
    try {
      // Logos still being looked up would be captured half-way (the sheet's broken one).
      // Minimal draws none unless its logos are on.
      if (drawsLogos) await whenLogosSettled();
      await exportCanvasJpg(element, {
        width: canvasW,
        height: canvasH,
        backgroundSrc: getCanvasTheme(theme).exportBg,
        // e.g. "AI Agents - Sep 2026 - Light - Vertical"
        fileName: `${htmlToText(title)} - ${htmlToText(date)} - ${getCanvasTheme(theme).label} - ${sizeLabel}`,
        onProgress: setExportProgress,
      });
      toast.success("JPG exported successfully");
    } catch (err) {
      console.error(err);
      toast.error("Failed to export JPG");
    } finally {
      setIsExporting(false);
      setExportProgress(null);
    }
  };

  // Sheet columns parseSheet reads back; "Name · description" splits again on load,
  // and the logo is the one each company actually shows.
  const sheetRows = () =>
    items.map((i) => [
      String(i.rank),
      i.description ? `${i.name} · ${i.description}` : i.name,
      resolvedLogoSync(i.logoUrl, i.website, logoSources.logoDevToken),
      i.valueText ?? i.valueLabel ?? (i.value !== undefined ? String(i.value) : ""),
      i.website ?? "",
    ]);
  const sheetTsv = (rows: string[][]) =>
    toSheetTsv({ title, date, header: ["position", "company", "logo", "value", "url"], rows });

  // What didn't fit at a phone-readable size; shown above Download.
  const tip =
    shownView === "list" && !legacy && !minimal && columns === "one" && items.length > ONE_COLUMN_MAX
      ? "Try Auto columns, or fewer companies."
      : size === "vertical"
        ? "Try fewer companies."
        : "Try Vertical, or fewer companies.";
  const legibilityWarning = items.length > 0 && legibility && (legibility.shrunkNames > 0 || legibility.logoOnly > 0) && (
    <SidebarWarning>
      {legibility.shrunkNames > 0 ? (
        <p>
          Too many companies to stay readable on a phone: names are about{" "}
          {phonePt(legibility.smallestName, canvasW).toFixed(1)}pt (readable from {PRIMARY_MIN_PT}pt). {tip}
        </p>
      ) : (
        <p>
          {legibility.logoOnly} {legibility.logoOnly === 1 ? "company shows" : "companies show"} only the logo: not
          enough room for a name that reads on a phone. {tip}
        </p>
      )}
    </SidebarWarning>
  );

  const sidebarSummary: DataSummary | null = summary && {
    ...summary,
    // Live count, so it follows edits.
    headline: `${items.length} companies · ${
      shownView === "list"
        ? summary.layout === "bento"
          ? "List, ranked by value"
          : "List, in rank order"
        : summary.layout === "bento"
          ? "Bento, sized by value"
          : "Grid, equal tiles in rank order"
    }`,
    notes:
      atMinimum > 0
        ? [`${atMinimum} shown at minimum size, so they are larger than their value (not to scale).`]
        : undefined,
  };

  return (
    // The sheet's Logo.dev key lets companies without a working logo be looked up there too.
    <LogoSourcesProvider value={logoSources}>
      <Toaster position="top-center" richColors />
      <SheetSidebar
        toolName="Top List"
        sizes={SIZES}
        size={size}
        onSizeChange={setSize}
        theme={theme}
        onThemeChange={(t) => {
          // The popover's anchor goes away when the List switches between rows and cards.
          setEditing(null);
          setTheme(t);
        }}
        themePreview={ThemePreview}
        showPresentedBy={showPresentedBy}
        onShowPresentedByChange={setShowPresentedBy}
        designExtra={
          // Minimal is always a plain numbered list: only its logos can be switched on.
          minimal ? (
            <div className="flex items-center justify-between p-3 bg-surface-2 rounded-lg border border-border-subtle">
              <Label className="text-sm text-text-primary">Show Company Logos</Label>
              <Switch checked={minimalLogos} onCheckedChange={(on) => setMinimalLogoShow(on ? "show" : "hide")} />
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <Label className="text-xs font-medium text-text-dim uppercase tracking-wide">Layout</Label>
                <Segmented
                  options={[
                    { id: "list" as const, label: "List", icon: ListNumbers },
                    { id: "grid" as const, label: "Grid", icon: SquaresFour },
                  ]}
                  value={view}
                  onChange={setView}
                />
              </div>
              {/* The legacy List keeps the old columns, but has the rank styles too. */}
              {view === "list" && (
                <>
                  {!legacy && (
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-text-dim uppercase tracking-wide">Columns</Label>
                      <Segmented
                        options={[
                          { id: "auto" as const, label: "Auto" },
                          { id: "one" as const, label: "One" },
                        ]}
                        value={columns}
                        onChange={setColumns}
                      />
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-text-dim uppercase tracking-wide">Rank</Label>
                    <Segmented
                      options={[
                        { id: "badge" as const, label: "Badge" },
                        { id: "number" as const, label: "Number" },
                        { id: "tab" as const, label: "Tab" },
                        { id: "circle" as const, label: "Circle" },
                      ]}
                      value={legacy ? classicRank : rankStyle}
                      onChange={legacy ? setClassicRank : setRankStyle}
                    />
                  </div>
                </>
              )}
            </>
          )
        }
        summary={sidebarSummary}
        editPanel={
          <EditPanel
            hint="Click a tile to edit it."
            dirty={history.dirty}
            canUndo={history.canUndo}
            canRedo={history.canRedo}
            onUndo={history.undo}
            onRedo={history.redo}
            onReset={history.reset}
            addLabel="Add company"
            onAdd={(anchor) => setEditing({ target: { kind: "new" }, anchor })}
            onDownloadTsv={() => {
              const rows = sheetRows();
              downloadSheetTsv(htmlToText(title) || "Top List", sheetTsv(rows), rows, 1);
            }}
            onCopyTsv={() => {
              const rows = sheetRows();
              void copySheetTsv(sheetTsv(rows), rows, 1);
            }}
          />
        }
        columnsHint={
          <>
            Columns: <span className="font-mono">name</span>, <span className="font-mono">logo</span>, and
            optionally <span className="font-mono">position</span>. Add a <span className="font-mono">value</span>{" "}
            column (4.2T, 91.5B, ~$361M) to switch to the Bento layout, sized by value.
          </>
        }
        examples={EXAMPLES}
        onLoadText={guardedLoadText}
        onLoadSheet={guardedLoadSheet}
        onUnload={unloadList}
        onExportJpg={handleExportJpg}
        isExporting={isExporting}
        exportProgress={exportProgress}
        logoUrls={logoUrls}
        warnings={[
          legibilityWarning && <Fragment key="legibility">{legibilityWarning}</Fragment>,
          drawsLogos && lowResLogos.length > 0 && <LowResWarning key="low-res" names={lowResLogos} />,
        ]}
      >
        <CanvasFrame
          ref={canvasRef}
          exportId={EXPORT_AREA_ID}
          width={canvasW}
          height={canvasH}
          spacing={
            minimal
              ? // The subtitle at half the title (CanvasFrame keeps it no smaller), so the big title stays the one statement.
                { ...preset, sitePadding: preset.classicSitePadding, subtitleFontSize: preset.titleFontSize / 2 }
              : legacy
                ? { ...preset, sitePadding: preset.classicSitePadding }
                : preset
          }
          theme={theme}
          title={title}
          onTitleChange={setTitle}
          subtitle={date}
          onSubtitleChange={setDate}
          showPresentedBy={showPresentedBy}
          presentedById="massiveLogo_grad_toplist"
          headerStyle={legacy || minimal ? "centered" : "side"}
          titleFit={titleFit}
          // The placeholder reports its own space while nothing is loaded.
          headerOffset={listTopSpace}
          corner={<VersionSwitch confirmLeave={confirmDiscard} />}
          empty={items.length === 0}
          placeholder={
            <TileCanvas
              view={view}
              legacy={legacy}
              minimal={minimal}
              minimalLogos={minimalLogos}
              layout={layout}
              columns={columns}
              rankStyle={legacy ? classicRank : rankStyle}
              items={placeholder}
              symbol={symbol}
              minTileSide={preset.minTileSide}
              legible={legible}
              onTopSpaceChange={setListTopSpace}
              tileGap={preset.tileGap}
            />
          }
          onLoadExample={loadFirstExample}
        >
          <TileCanvas
            view={view}
            legacy={legacy}
            minimal={minimal}
            minimalLogos={minimalLogos}
            layout={layout}
            columns={columns}
            rankStyle={legacy ? classicRank : rankStyle}
            items={items}
            symbol={symbol}
            minTileSide={preset.minTileSide}
            legible={legible}
            onLegibilityChange={setLegibility}
            onTopSpaceChange={setListTopSpace}
            tileGap={preset.tileGap}
            onMinimumCountChange={setAtMinimum}
            onEdit={isExporting ? undefined : (id, anchor) => setEditing({ target: { kind: "item", id }, anchor })}
          />
        </CanvasFrame>
        <EditPopover anchor={editing?.anchor ?? null} onCancel={() => setEditing(null)}>
          {editing && (
            <ListEditor
              // A fresh form (and draft) for each target.
              key={JSON.stringify(editing.target)}
              target={editing.target}
              items={items}
              layout={layout}
              onCommit={history.commit}
              onClose={() => setEditing(null)}
            />
          )}
        </EditPopover>
      </SheetSidebar>
    </LogoSourcesProvider>
  );
}
