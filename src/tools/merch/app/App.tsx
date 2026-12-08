import { useEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent } from "react";
import { useSearchParams } from "react-router";
import { ArrowSquareOut, DownloadSimple, ListBullets } from "@phosphor-icons/react";
import { SidebarLayout } from "@/shared/components/SidebarLayout";
import { ImageButton } from "@/tools/content/app/components/Lightbox";
import { PRODUCTS, mockupThumbUrl, mockupUrl, pdfUrl, pngUrl, svgUrl, thumbUrl, type MerchDesign, type MerchProduct } from "./products";

/** A round design's guides over its print file: the bleed dimmed, the face dashed, the safe line dotted. */
function Guides({ guides }: { guides: NonNullable<MerchProduct["guides"]> }) {
  const face = (guides.face / guides.art) * 100;
  const circle = (diameter: number, style: string) => {
    const size = (diameter / guides.art) * 100;
    return (
      <span
        aria-hidden
        className={`pointer-events-none absolute rounded-full border border-brand-light/80 ${style}`}
        style={{ width: `${size}%`, height: `${size}%`, left: `${(100 - size) / 2}%`, top: `${(100 - size) / 2}%` }}
      />
    );
  };
  return (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(circle closest-side, transparent ${face}%, rgba(18, 17, 23, 0.72) ${face}%)` }}
      />
      {circle(guides.face, "border-dashed")}
      {circle(guides.safe, "border-dotted opacity-60")}
    </>
  );
}

const FILE_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
};

type SavePicker = (options: {
  suggestedName: string;
  types?: { description: string; accept: Record<string, string[]> }[];
}) => Promise<FileSystemFileHandle>;

/**
 * Asks where to save, the same for every file type, where the browser can (Chromium's save picker): a plain download
 * link leaves that to the browser, and some send a PDF straight to Downloads while asking for a PNG. Elsewhere, or if
 * the picker fails, the link downloads as usual.
 */
async function saveWithPicker(event: ReactMouseEvent<HTMLAnchorElement>, href: string, fileName: string) {
  const picker = (window as Window & { showSaveFilePicker?: SavePicker }).showSaveFilePicker;
  if (!picker) return;
  event.preventDefault();
  const ext = fileName.slice(fileName.lastIndexOf("."));
  const type = FILE_TYPES[ext];
  try {
    const handle = await picker({
      suggestedName: fileName,
      types: type ? [{ description: ext.slice(1).toUpperCase(), accept: { [type]: [ext] } }] : undefined,
    });
    const file = await (await fetch(href)).blob();
    const writable = await handle.createWritable();
    await writable.write(file);
    await writable.close();
  } catch (err) {
    if ((err as Error).name === "AbortError") return;
    const link = document.createElement("a");
    link.href = href;
    link.download = fileName;
    link.click();
  }
}

function FileLink({ href, download, label }: { href: string; download: string; label: string }) {
  return (
    <a
      href={href}
      download={download}
      onClick={(event) => saveWithPicker(event, href, download)}
      className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 font-mono text-[0.7rem] text-text-mid hover:bg-surface-2 hover:text-text-primary"
    >
      <DownloadSimple size={12} weight="bold" />
      {label}
    </a>
  );
}

/** The usual grey checkerboard behind every preview, so the die-cut designs' transparent parts show as transparent */
const CHECKERBOARD: CSSProperties = {
  backgroundImage: "conic-gradient(#b8b8bd 25%, #9e9ea4 0 50%, #b8b8bd 0 75%, #9e9ea4 0)",
  backgroundSize: "16px 16px",
};
/** A design's ground as one CSS background, for the lightbox: its colour, or the checkerboard. */
const groundOf = (design: MerchDesign) =>
  design.ground ?? `${CHECKERBOARD.backgroundImage} 0 0 / ${CHECKERBOARD.backgroundSize}`;

function DesignCard({ product, design }: { product: MerchProduct; design: MerchDesign }) {
  return (
    <figure className="flex flex-col gap-2 rounded-lg border border-border-subtle bg-surface p-2">
      <ImageButton
        src={pngUrl(design.file)}
        alt={`${product.name}, ${design.name}`}
        caption={`${product.name} · ${design.name}`}
        ground={groundOf(design)}
        title="Open it larger"
        className="rounded-md"
      >
        {/* The preview is fitted inside the tile, so a tall one (a shirt's print, a card) can't stretch it as it loads
            and move the sections under it */}
        <span
          className={`relative block rounded-md ${product.wide ? "aspect-[2/1]" : "aspect-square"}`}
          style={design.ground ? { background: design.ground } : CHECKERBOARD}
        >
          <span className="absolute inset-3 flex items-center justify-center">
            <img
              src={pngUrl(design.file)}
              alt={`${product.name}, ${design.name}`}
              loading="lazy"
              className="block h-full w-full object-contain"
              style={design.previewWidth ? { width: design.previewWidth } : undefined}
            />
          </span>
          {product.guides && (
            <span className="absolute inset-3">
              <Guides guides={product.guides} />
            </span>
          )}
        </span>
      </ImageButton>
      <figcaption className="flex flex-col gap-0.5 px-1">
        <span className="truncate font-mono text-xs text-text-primary">{design.name}</span>
        <span className="-ml-1.5 flex">
          <FileLink href={pdfUrl(design.file)} download={`massive-${design.file}.pdf`} label="PDF" />
          <FileLink href={pngUrl(design.file)} download={`massive-${design.file}.png`} label="PNG" />
          {product.svg && <FileLink href={svgUrl(design.file)} download={`massive-${design.file}.svg`} label="SVG" />}
        </span>
      </figcaption>
    </figure>
  );
}

type MockupPhoto = { id: string; name?: string; designs?: string[] };

/**
 * A section's left column: one mockup at a time (a desk photo from `npm run merch:mockups`, or a vector one from
 * `npm run merch`), thumbnails to pick another when there are several, and the files that mockup shows. A product
 * whose mockup hasn't been made shows its first design in its place, and all its files.
 */
function ProductMedia({ product }: { product: MerchProduct }) {
  const [missing, setMissing] = useState<string[]>([]);
  const [picked, setPicked] = useState<string>();
  const mockups: MockupPhoto[] = (product.mockups ?? [{ id: product.id }]).filter((m) => !missing.includes(m.id));
  const current = mockups.find((m) => m.id === picked) ?? mockups[0];
  const designs = current?.designs ? product.designs.filter((d) => current.designs!.includes(d.file)) : product.designs;
  const hero = product.designs[0];
  const cards = product.wide ? "grid-cols-1 @sm:grid-cols-2" : "grid-cols-2 @sm:grid-cols-3 @xl:grid-cols-4";
  return (
    <div className="@container min-w-0 space-y-3">
      {current ? (
        <ImageButton
          src={mockupUrl(current.id)}
          alt={current.name ? `Mockup: the ${product.name}, ${current.name}` : `Mockup: the ${product.name}`}
          caption={current.name ? `${product.name} · ${current.name}` : `${product.name} · Mockup`}
          title="Open it larger"
          className="rounded-lg"
        >
          <img
            src={mockupUrl(current.id)}
            alt={
              current.name
                ? `Mockup: the ${product.name}, ${current.name}`
                : `Mockup: the ${product.name} designs on a desk, next to stationery for scale`
            }
            loading="lazy"
            onError={() => setMissing((ids) => [...ids, current.id])}
            className="block aspect-[3/2] h-auto w-full rounded-lg bg-surface-2 object-cover"
          />
        </ImageButton>
      ) : (
        hero && (
          <ImageButton
            src={pngUrl(hero.file)}
            alt={`${product.name}, ${hero.name}`}
            caption={`${product.name} · ${hero.name}`}
            ground={groundOf(hero)}
            title="Open it larger"
            className="rounded-lg"
          >
            <span
              className="flex aspect-[3/2] w-full items-center justify-center overflow-hidden rounded-lg p-6"
              style={hero.ground ? { background: hero.ground } : CHECKERBOARD}
            >
              <img src={pngUrl(hero.file)} alt={`${product.name}, ${hero.name}`} className="max-h-full max-w-full object-contain" />
            </span>
          </ImageButton>
        )
      )}
      {mockups.length > 1 && (
        <div role="group" aria-label="Mockups" className="flex flex-wrap gap-1.5">
          {mockups.map((mockup) => {
            const selected = mockup.id === current?.id;
            return (
              <button
                key={mockup.id}
                type="button"
                onClick={() => setPicked(mockup.id)}
                aria-pressed={selected}
                aria-label={mockup.name}
                title={mockup.name}
                className={`h-12 w-12 shrink-0 overflow-hidden rounded-md border bg-surface-2 transition-opacity ${
                  selected ? "border-brand ring-1 ring-brand" : "border-border-subtle opacity-60 hover:opacity-100"
                }`}
              >
                <img src={mockupThumbUrl(mockup.id)} alt="" className="h-full w-full object-cover" />
              </button>
            );
          })}
        </div>
      )}
      {/* The hero gets a caption line the same height as the mockup's, so a missing mockup doesn't move the page */}
      {current ? (
        <div className={`flex min-h-6 flex-wrap items-center gap-x-3 ${current.name ? "justify-between" : "-ml-1.5"}`}>
          {current.name && <span className="text-sm text-text-primary">{current.name}</span>}
          <span className={current.name ? "-mr-1.5" : ""}>
            <FileLink href={mockupUrl(current.id)} download={`massive-${current.id}-mockup.jpg`} label="Mockup (JPG)" />
          </span>
        </div>
      ) : (
        hero && (
          <div className="flex min-h-6 items-center">
            <span className="text-sm text-text-primary">{hero.name}</span>
          </div>
        )
      )}
      <div className="space-y-2 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <h3 className="text-sm font-medium text-text-primary">Files</h3>
          {product.printFile && (
            <span className="-mr-1.5">
              <FileLink href={pdfUrl(product.printFile)} download={`massive-${product.printFile}.pdf`} label="Print file (PDF)" />
            </span>
          )}
        </div>
        <div className={`grid gap-3 ${cards}`}>
          {designs.map((design) => (
            <DesignCard key={design.file} product={product} design={design} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** A product's table: a cell's first line as the value, any lines after it smaller and dimmer. */
function NotesTable({ table }: { table: NonNullable<MerchProduct["table"]> }) {
  return (
    <div className="space-y-1.5">
      <h3 className="text-sm font-medium text-text-primary">{table.title}</h3>
      {table.caption && <p className="text-sm text-text-mid">{table.caption}</p>}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr>
              {table.head.map((cell) => (
                <th key={cell} className="whitespace-nowrap border-b border-border-subtle py-1.5 pr-3 text-xs font-medium text-text-dim last:pr-0 sm:pr-4">
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row[0]} className="border-b border-border-subtle last:border-0">
                {row.map((cell, i) => {
                  const [value, ...gloss] = cell.split("\n");
                  return (
                    <td key={i} className="py-2 pr-3 align-top last:pr-0 sm:pr-4">
                      <span className={i === 0 ? "text-text-primary" : "whitespace-nowrap text-text-mid"}>{value}</span>
                      {gloss.map((line) => (
                        <span key={line} className={`block text-xs text-text-dim ${i === 0 ? "" : "whitespace-nowrap"}`}>
                          {line}
                        </span>
                      ))}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const sectionId = (id: string) => `merch-${id}`;

/** The products in the order the tab shows them: the live ones, then the archived ones, under their own heading */
const LIVE = PRODUCTS.filter((product) => !product.archived);
const ARCHIVED = PRODUCTS.filter((product) => product.archived);
const ORDERED = [...LIVE, ...ARCHIVED];

/** Archived products stay usable, just quieter: dimmed until pointed at or focused */
const DIMMED = "opacity-50 transition-opacity hover:opacity-100 focus-within:opacity-100";

/**
 * The product, small and square (thumbs.mjs makes the images): its first mockup, the one its section shows first, or
 * with none, its first design on its ground as its card has it. A tall design (a tote's strip, its front over its
 * back) fills the square from the top, so it shows the front, not a sliver.
 */
function SectionThumb({ product }: { product: MerchProduct }) {
  const design = product.designs[0];
  const mockup = (product.mockups ?? [{ id: product.id }])[0]?.id;
  const [source, setSource] = useState<"mockup" | "design" | "none">(mockup ? "mockup" : "design");
  const [tall, setTall] = useState(false);
  const frame = "flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border-subtle";
  if (source === "mockup" && mockup) {
    return (
      <span aria-hidden className={`${frame} bg-surface-2`}>
        <img src={mockupThumbUrl(mockup)} alt="" onError={() => setSource("design")} className="h-full w-full object-cover" />
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className={`${frame} ${tall ? "" : "p-0.5"}`}
      style={design?.ground ? { background: design.ground } : { ...CHECKERBOARD, backgroundSize: "8px 8px" }}
    >
      {design && source === "design" && (
        <img
          src={thumbUrl(design.file)}
          alt=""
          onError={() => setSource("none")}
          onLoad={(e) => setTall(e.currentTarget.naturalHeight > e.currentTarget.naturalWidth * 1.4)}
          className={tall ? "h-full w-full object-cover object-top" : "max-h-full max-w-full object-contain"}
        />
      )}
    </span>
  );
}

/** One entry per product, each a jump to its section, the archived ones last and dimmed. `active` is the section in view. */
function SectionList({ active, onJump }: { active: string; onJump: (id: string) => void }) {
  const entry = (product: MerchProduct) => (
    <button
      key={product.id}
      onClick={() => onJump(product.id)}
      aria-current={product.id === active ? "location" : undefined}
      className={`flex w-full items-center gap-2.5 rounded-lg border px-2 py-1.5 text-left transition-colors ${
        product.id === active ? "border-brand/30 bg-surface-2" : "border-transparent hover:bg-surface-2"
      } ${product.archived && product.id !== active ? DIMMED : ""}`}
    >
      <SectionThumb product={product} />
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm text-text-primary">{product.name}</span>
        <span className="truncate font-mono text-[10px] text-text-dim">
          {[`${product.designs.length} design${product.designs.length === 1 ? "" : "s"}`, product.vendor?.name].filter(Boolean).join(" · ")}
        </span>
      </span>
    </button>
  );
  return (
    <nav aria-label="Merch sections" className="p-2">
      {LIVE.map(entry)}
      {ARCHIVED.length > 0 && (
        <>
          <div className="mx-2 mt-3 mb-1 border-t border-border-subtle pt-3 text-xs font-semibold uppercase tracking-widest text-text-dim">
            Archived
          </div>
          {ARCHIVED.map(entry)}
        </>
      )}
    </nav>
  );
}

/** A section's right column: the vendor and the specs, what to tell them, how to order and the sizes. */
function ProductDetails({ product }: { product: MerchProduct }) {
  return (
    <div className="min-w-0 space-y-4">
      <div className="space-y-3 rounded-lg border border-border-subtle bg-surface p-4">
        {product.vendor && (
          <div className="space-y-0.5">
            <div className="text-xs text-text-dim">Vendor</div>
            <a
              href={product.vendor.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-sm text-brand-light hover:underline"
            >
              {product.vendor.name}
              <ArrowSquareOut size={12} weight="bold" />
            </a>
          </div>
        )}
        <div className="space-y-0.5">
          <div className="text-xs text-text-dim">Specs</div>
          <ul className="list-disc space-y-0.5 pl-4 text-sm text-text-mid marker:text-text-dim">
            {product.specs.map((spec) => (
              // Mono only for code: the one spec that's a command
              <li key={spec}>{spec.startsWith("npm run ") ? <code className="font-mono text-xs">{spec}</code> : spec}</li>
            ))}
          </ul>
        </div>
      </div>
      <p className="text-sm text-text-mid">{product.notes}</p>
      {product.steps && (
        <div className="space-y-1.5">
          <h3 className="text-sm font-medium text-text-primary">How to order</h3>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-text-mid marker:text-text-dim">
            {product.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      )}
      {product.table && <NotesTable table={product.table} />}
    </div>
  );
}

/**
 * A product: its name, then two columns where the section is wide enough (one on narrower windows and phones). Left,
 * the mockup and the files to download; right, the vendor, specs, notes, steps and sizes.
 */
function ProductSection({ product }: { product: MerchProduct }) {
  return (
    <section
      id={sectionId(product.id)}
      className={`@container border-t border-border-subtle px-3 py-5 md:px-6 md:py-7 ${product.archived ? DIMMED : ""}`}
    >
      <h2 className="text-lg md:text-xl">{product.name}</h2>
      <div className="mt-4 grid max-w-7xl items-start gap-6 @4xl:grid-cols-2 @4xl:gap-8">
        <ProductMedia product={product} />
        <ProductDetails product={product} />
      </div>
    </section>
  );
}

/**
 * Print files for Massive buttons and pins, made by `npm run merch` from scripts/merch/merch.html.
 * Each design downloads as a vector PDF (what the vendors want) or a 600 dpi PNG.
 */
export default function App() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [active, setActive] = useState(ORDERED[0].id);
  // State, not a ref: phones and desktop draw the main area in different trees, so it remounts.
  const [main, setMain] = useState<HTMLDivElement | null>(null);
  const [params, setParams] = useSearchParams();

  // A link to a product (?item=<id>, which a click in the list sets) opens on its section, once.
  const linked = useRef(params.get("item"));
  useEffect(() => {
    const id = linked.current;
    if (!main || !id) return;
    linked.current = null;
    document.getElementById(sectionId(id))?.scrollIntoView({ block: "start" });
  }, [main]);

  // The section in view is the last one whose top is above a third of the way down, or the last one once
  // the page is scrolled to the bottom (it may be too short to reach that line).
  useEffect(() => {
    if (!main) return;
    const onScroll = () => {
      const line = main.getBoundingClientRect().top + main.clientHeight / 3;
      const atBottom = main.scrollTop > 0 && main.scrollTop + main.clientHeight >= main.scrollHeight - 2;
      let current = ORDERED[0].id;
      for (const product of ORDERED) {
        const top = document.getElementById(sectionId(product.id))?.getBoundingClientRect().top;
        if (top !== undefined && top <= line) current = product.id;
      }
      setActive(atBottom ? ORDERED[ORDERED.length - 1].id : current);
    };
    onScroll();
    main.addEventListener("scroll", onScroll, { passive: true });
    return () => main.removeEventListener("scroll", onScroll);
  }, [main]);

  const jump = (id: string) => {
    setDrawerOpen(false);
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.set("item", id);
        return next;
      },
      { replace: true },
    );
    document.getElementById(sectionId(id))?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const list = <SectionList active={active} onJump={jump} />;

  return (
    <SidebarLayout
      sidebar={
        <div className="flex w-80 shrink-0 flex-col border-r border-border-subtle bg-surface">
          <div className="flex shrink-0 items-center border-b border-border-subtle px-4 py-3">
            <span className="font-mono text-xs font-semibold uppercase tracking-widest text-text-dim">Merch</span>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{list}</div>
        </div>
      }
      drawerTitle="Merch"
      drawerContent={list}
      drawerOpen={drawerOpen}
      onDrawerOpenChange={setDrawerOpen}
      editLabel="Merch List"
      editIcon={ListBullets}
      editFullWidth
    >
      <div ref={setMain} className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        <header className="space-y-3 px-3 pt-4 pb-5 md:px-6 md:pt-8 md:pb-7">
          <h1 className="text-xl md:text-2xl">Merch</h1>
          <p className="max-w-3xl text-sm text-text-dim">
            Print files for Massive buttons, pins, stickers, T-shirts, tote bags, mugs, water bottles, bucket hats, hip packs,
            promo cards, brochures and pajamas: the logo, the mountain,
            It’s Massive and the sleepy mountains. Each one is sized to its vendor’s template, ready to upload.
          </p>
        </header>
        {LIVE.map((product) => (
          <ProductSection key={product.id} product={product} />
        ))}
        {ARCHIVED.length > 0 && (
          <>
            <div className="space-y-1 border-t-4 border-border-subtle px-3 pt-8 pb-3 md:px-6 md:pt-12">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-text-dim">Archived</h2>
              <p className="max-w-3xl text-sm text-text-dim">Done with, as their event has passed or the design was set aside: kept here for reference and reprints.</p>
            </div>
            {ARCHIVED.map((product) => (
              <ProductSection key={product.id} product={product} />
            ))}
          </>
        )}
      </div>
    </SidebarLayout>
  );
}
