import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Columns, SquaresFour } from "@phosphor-icons/react";
import { Toaster, toast } from "sonner";
import { CanvasFrame } from "@/shared/canvas/CanvasFrame";
import { Segmented } from "@/shared/canvas/DesignPanel";
import { EditPanel } from "@/shared/canvas/edit/EditPanel";
import { EditPopover } from "@/shared/canvas/edit/EditPopover";
import { copySheetTsv, downloadSheetTsv, toSheetTsv } from "@/shared/canvas/edit/sheetExport";
import { useDiscardGuard, useEditHistory } from "@/shared/canvas/edit/useEditHistory";
import { ExportProgress, exportCanvasJpg } from "@/shared/canvas/exportJpg";
import { LogoSourcesProvider } from "@/shared/canvas/logos/LogoSourcesContext";
import { LowResWarning } from "@/shared/canvas/logos/LowResWarning";
import { resolvedLogoSync, useLowResLogos, whenLogosSettled } from "@/shared/canvas/logos/resolve";
import { INITIALS, logoDevTokenFrom } from "@/shared/canvas/logos/sources";
import { legibleSizes } from "@/shared/canvas/legibility";
import { DataSummary, SheetSidebar } from "@/shared/canvas/SheetSidebar";
import { escapeHtml, htmlToText } from "@/shared/canvas/sheetText";
import { CANVAS_SIZES, CanvasSizeId, DEFAULT_CANVAS_SIZE, FRAME_SPACING, TILE_GAP } from "@/shared/canvas/sizes";
import { useRemembered } from "@/shared/canvas/remembered";
import type { ThemePreviewProps } from "@/shared/canvas/ThemePicker";
import { CANVAS_THEME_IDS, CanvasThemeId, getCanvasTheme } from "@/shared/canvas/themes";
import { VersionSwitch } from "@/shared/canvas/ToolVersion";
import { clearSheetParam, useSheetLoader } from "@/shared/canvas/useSheetLoader";
import { SidebarWarning } from "@/shared/components/SidebarLayout";
import { Label } from "@/shared/components/ui/label";
import { warmImageCache } from "@/shared/utils/imageDataUrl";
import { ColumnCountPicker } from "./components/ColumnCountPicker";
import { FitWarning } from "./components/FitWarning";
import { FitInfo, MapCanvas, MapView } from "./components/MapCanvas";
import { MapEditor, MapEditTarget } from "./components/MapEditor";
import { ThemePreview } from "./components/ThemePreview";
import { EXAMPLES } from "./constants";
import { MAX_COLUMNS, MAX_STRETCH } from "./utils/columns";
import type { FitMode } from "./utils/layout";
import { Category, parseSheet } from "./utils/parseSheet";
import { placeholderCategories } from "./utils/placeholder";

const EXPORT_AREA_ID = "market-map-export-area";
const MAP_VIEWS: readonly MapView[] = ["columns", "tiles"];
const DEFAULT_TITLE = "<b>Market Map</b>";
const DEFAULT_DATE = "<b>By Massive</b>";

interface LoadedSummary extends Omit<DataSummary, "headline" | "notes"> {
  categoryCount: number;
}

export default function App() {
  // The map's data, as loaded and then edited on the canvas (with undo).
  const history = useEditHistory<Category[]>([]);
  const categories = history.value;
  const confirmDiscard = useDiscardGuard(history.dirty);
  // The open click-to-edit popover: what it edits and where it's anchored.
  const [editing, setEditing] = useState<{ target: MapEditTarget; anchor: HTMLElement } | null>(null);
  const [title, setTitle] = useState(DEFAULT_TITLE);
  const [date, setDate] = useState(DEFAULT_DATE);
  const [size, setSize] = useState<CanvasSizeId>(DEFAULT_CANVAS_SIZE);
  // Theme and layout open as they were last time in this browser.
  const [theme, setTheme] = useRemembered<CanvasThemeId>("market-map.theme", "light-legacy", CANVAS_THEME_IDS);
  // Columns or tiles; picked in the sidebar and kept across loads.
  const [view, setView] = useRemembered<MapView>("market-map.layout", "columns", MAP_VIEWS);
  // Columns view, modern themes: a column count picked by hand (null: automatic), and the
  // sheet's __COLUMNS__, where the picker's first step goes. Both start over with each sheet.
  const [columnCount, setColumnCount] = useState<number | null>(null);
  const [sheetColumns, setSheetColumns] = useState<number | undefined>(undefined);
  const [showPresentedBy, setShowPresentedBy] = useState(true);
  const [summary, setSummary] = useState<LoadedSummary | null>(null);
  // How a map too big for readable pills is made to fit; kept across loads.
  const [fitMode, setFitMode] = useState<FitMode>("shrink");
  const [fit, setFit] = useState<FitInfo | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);

  const canvasRef = useRef<HTMLDivElement>(null);
  const { width: canvasW, height: canvasH, label: sizeLabel } = CANVAS_SIZES.find((s) => s.id === size)!;
  // The smallest pill text that still reads once a feed shrinks the image on a phone.
  const minFont = legibleSizes(canvasW).primary;
  // Legacy themes draw the old tool's columns of cards, and minimal ones plain columns of
  // names, whatever the Layout.
  const { legacy, minimal } = getCanvasTheme(theme);
  const shownView: MapView = legacy || minimal ? "columns" : view;
  // Drawn faded on the empty canvas: a typical map, or a hundred companies for Minimal.
  const placeholder = useMemo(() => placeholderCategories(minimal), [minimal]);
  // Minimal centres the title, about two lines: 1.5 to 2 times the readable name size (60px at
  // 1080 wide), and at most a fifteenth of the canvas height, so a dense map keeps the room for
  // its names (Horizontal stays at 1.5 times, 80px).
  const titleFit = useMemo(() => {
    if (!minimal) return undefined;
    const min = minFont * 1.5;
    return { min, max: Math.max(min, Math.min(minFont * 2, canvasH / 15)) };
  }, [minimal, minFont, canvasH]);
  // A count picked for a bigger map still fits after categories are removed.
  const maxColumns = Math.max(1, Math.min(MAX_COLUMNS, categories.length));
  const pickedColumns = columnCount === null ? undefined : Math.min(columnCount, maxColumns);
  // A card stretched past what the automatic count allows: by a count picked by hand (modern
  // themes), or, in any theme, when fewer columns don't fit at the name size.
  const overStretched =
    shownView === "columns" && fit?.stretch && fit.stretch.ratio > MAX_STRETCH ? fit.stretch : null;
  const stretchPicked = !legacy && pickedColumns !== undefined;
  // The theme cards preview the chosen layout.
  const themePreview = useMemo(
    () =>
      function Preview(props: ThemePreviewProps) {
        return <ThemePreview {...props} view={view} />;
      },
    [view],
  );
  const companyCount = categories.reduce((n, c) => n + c.companies.length, 0);
  const logoUrls = useMemo(() => categories.flatMap((c) => c.companies.map((co) => co.logoUrl)), [categories]);
  const logoSources = useMemo(() => ({ logoDevToken: logoDevTokenFrom(logoUrls) }), [logoUrls]);
  const companies = useMemo(() => categories.flatMap((c) => c.companies), [categories]);
  const lowResLogos = useLowResLogos(companies, logoSources.logoDevToken);

  // Convert logos ahead (on load and after edits), so Download JPG doesn't wait for them.
  useEffect(() => warmImageCache(logoUrls.filter((u) => u !== INITIALS)), [logoUrls]);

  const loadText = useCallback((text: string, delimiter: string | undefined, source: string) => {
    const sheet = parseSheet(text, delimiter);
    if (sheet.companyCount === 0) {
      toast.error("No companies found. The sheet needs category, company and logo columns.");
      history.load([]);
      setSummary({ count: 0, categoryCount: 0, skipped: sheet.skipped, duplicateNames: [] });
      return;
    }
    setEditing(null);
    history.load(sheet.categories);
    setColumnCount(null);
    setSheetColumns(sheet.columns);
    // Sheet text goes into a contentEditable as HTML, so escape it first.
    if (sheet.title) setTitle(`<b>${escapeHtml(sheet.title)}</b>`);
    if (sheet.date) setDate(`<b>${escapeHtml(sheet.date)}</b>`);
    setSummary({
      count: sheet.companyCount,
      categoryCount: sheet.categories.length,
      skipped: sheet.skipped,
      duplicateNames: sheet.duplicateNames,
    });

    const skippedNote = sheet.skipped.length > 0 ? ` (${sheet.skipped.length} rows skipped)` : "";
    toast.success(
      `Loaded ${sheet.companyCount} companies in ${sheet.categories.length} categories from ${source}${skippedNote}`,
    );
    // history.load is stable.
  }, []);

  // Also loads ?e=<sheet> on open (the dashboard's "Open in editor").
  const loadSheet = useSheetLoader(loadText);
  const loadFirstExample = () => loadSheet(EXAMPLES[0].url, EXAMPLES[0].label);

  // Loading another sheet or unloading throws edits away: ask first.
  const guardedLoadText: typeof loadText = (...args) => {
    if (confirmDiscard()) loadText(...args);
  };
  const guardedLoadSheet: typeof loadSheet = async (...args) => {
    if (confirmDiscard()) await loadSheet(...args);
  };

  const unloadMap = () => {
    if (!confirmDiscard()) return;
    setEditing(null);
    history.load([]);
    setSummary(null);
    setFit(null);
    setColumnCount(null);
    setSheetColumns(undefined);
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
      // Minimal draws none.
      if (!minimal) await whenLogosSettled();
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

  // Sheet columns parseSheet reads back, with the logo each company actually shows.
  const sheetRows = () =>
    categories.flatMap((c) =>
      c.companies.map((co) => [
        c.name,
        co.name,
        resolvedLogoSync(co.logoUrl, co.website, logoSources.logoDevToken),
        co.website ?? "",
      ]),
    );
  const sheetTsv = (rows: string[][]) =>
    toSheetTsv({ title, date, header: ["category", "company", "logo", "url"], rows });

  const sidebarSummary: DataSummary | null = summary && {
    ...summary,
    // Live counts, so they follow edits.
    headline: `${categories.length} categories · ${companyCount} companies`,
  };

  return (
    // The sheet's Logo.dev key lets companies without a working logo be looked up there too.
    <LogoSourcesProvider value={logoSources}>
      <Toaster position="top-center" richColors />
      <SheetSidebar
        toolName="Market Map"
        sizes={CANVAS_SIZES}
        size={size}
        onSizeChange={setSize}
        theme={theme}
        onThemeChange={(t) => {
          // The popover's anchor goes away when the map is drawn again (legacy cards or not).
          setEditing(null);
          setTheme(t);
        }}
        themePreview={themePreview}
        showPresentedBy={showPresentedBy}
        onShowPresentedByChange={setShowPresentedBy}
        designExtra={
          // Legacy themes are always the old columns, so there's nothing to pick. Minimal ones
          // are always columns too, but keep the column count.
          !legacy && (
            <div className="space-y-2">
              {!minimal && (
                <>
                  <Label className="text-xs font-medium text-text-dim uppercase tracking-wide">Layout</Label>
                  <Segmented
                    options={[
                      { id: "columns" as const, label: "Columns", icon: Columns },
                      { id: "tiles" as const, label: "Tiles", icon: SquaresFour },
                    ]}
                    value={view}
                    onChange={(v) => {
                      setEditing(null);
                      setView(v);
                    }}
                  />
                </>
              )}
              {shownView === "columns" && categories.length > 0 && (
                <ColumnCountPicker
                  value={pickedColumns ?? null}
                  autoValue={fit?.columns}
                  sheetValue={sheetColumns}
                  max={maxColumns}
                  onChange={(n) => {
                    setEditing(null);
                    setColumnCount(n);
                  }}
                />
              )}
            </div>
          )
        }
        summary={sidebarSummary}
        editPanel={
          <EditPanel
            hint="Click a company or category on the map to edit it."
            dirty={history.dirty}
            canUndo={history.canUndo}
            canRedo={history.canRedo}
            onUndo={history.undo}
            onRedo={history.redo}
            onReset={history.reset}
            addLabel="Add category"
            onAdd={(anchor) => setEditing({ target: { kind: "new-category" }, anchor })}
            onDownloadTsv={() => {
              const rows = sheetRows();
              downloadSheetTsv(htmlToText(title) || "Market Map", sheetTsv(rows), rows, 1);
            }}
            onCopyTsv={() => {
              const rows = sheetRows();
              void copySheetTsv(sheetTsv(rows), rows, 1);
            }}
          />
        }
        columnsHint={
          <>
            Columns: <span className="font-mono">category</span>, <span className="font-mono">company</span>,{" "}
            <span className="font-mono">logo</span>. One row per company; each category becomes a card (Columns)
            or a tile (Tiles), sized to fit its companies.
          </>
        }
        examples={EXAMPLES}
        onLoadText={guardedLoadText}
        onLoadSheet={guardedLoadSheet}
        onUnload={unloadMap}
        unloadLabel="Unload map"
        onExportJpg={handleExportJpg}
        isExporting={isExporting}
        exportProgress={exportProgress}
        logoUrls={logoUrls}
        warnings={[
          fit && categories.length > 0 && (!fit.readable || fit.hidden.length > 0) && (
            <FitWarning
              key="fit"
              fit={fit}
              fitMode={fitMode}
              onFitModeChange={setFitMode}
              companyCount={companyCount}
              canvasWidth={canvasW}
              suggestVertical={size !== "vertical"}
            />
          ),
          overStretched && (
            <SidebarWarning key="stretch">
              {stretchPicked ? (
                <>
                  At {pickedColumns} columns, “{overStretched.category}” stretches to{" "}
                  {overStretched.ratio.toFixed(1)}× its height to line up with the other columns. Automatic allows up
                  to {MAX_STRETCH}×: try fewer columns, or reset to automatic.
                </>
              ) : (
                <>
                  “{overStretched.category}” stretches to {overStretched.ratio.toFixed(1)}× its height to line up with
                  the other columns, past the {MAX_STRETCH}× allowed. Fewer columns don't fit at this name size, so
                  the map keeps {fit?.columns}.
                </>
              )}
            </SidebarWarning>
          ),
          !minimal && lowResLogos.length > 0 && <LowResWarning key="low-res" names={lowResLogos} />,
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
                { ...FRAME_SPACING[size], subtitleFontSize: FRAME_SPACING[size].titleFontSize / 2 }
              : FRAME_SPACING[size]
          }
          theme={theme}
          title={title}
          onTitleChange={setTitle}
          subtitle={date}
          onSubtitleChange={setDate}
          showPresentedBy={showPresentedBy}
          presentedById="massiveLogo_grad_marketmap"
          headerStyle={minimal ? "centered" : "side"}
          titleFit={titleFit}
          corner={<VersionSwitch confirmLeave={confirmDiscard} />}
          empty={categories.length === 0}
          placeholder={
            <MapCanvas
              categories={placeholder}
              view={shownView}
              legacy={legacy}
              minimal={minimal}
              tileGap={TILE_GAP}
              fitMode={fitMode}
              minFont={minFont}
            />
          }
          onLoadExample={loadFirstExample}
        >
          <MapCanvas
            categories={categories}
            view={shownView}
            legacy={legacy}
            minimal={minimal}
            tileGap={TILE_GAP}
            fitMode={fitMode}
            minFont={minFont}
            columns={legacy ? undefined : pickedColumns}
            onFitChange={setFit}
            onEdit={isExporting ? undefined : (target, anchor) => setEditing({ target, anchor })}
          />
        </CanvasFrame>
        <EditPopover anchor={editing?.anchor ?? null} onCancel={() => setEditing(null)}>
          {editing && (
            <MapEditor
              // A fresh form (and draft) for each target.
              key={JSON.stringify(editing.target)}
              target={editing.target}
              categories={categories}
              hidden={fit?.hidden ?? []}
              onCommit={history.commit}
              onNavigate={(target) => setEditing((e) => e && { ...e, target })}
              onClose={() => setEditing(null)}
            />
          )}
        </EditPopover>
      </SheetSidebar>
    </LogoSourcesProvider>
  );
}
