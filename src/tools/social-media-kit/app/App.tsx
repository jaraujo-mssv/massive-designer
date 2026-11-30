import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ImgHTMLAttributes,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { Link, useSearchParams } from "react-router";
import { DownloadSimple, LinkedinLogo, ListBullets, XLogo, type Icon } from "@phosphor-icons/react";
import { SidebarLayout } from "@/shared/components/SidebarLayout";
import {
  AVATARS,
  AVATAR_ID,
  AVATAR_SIZE,
  BANNERS,
  PERSON_PHOTO,
  avatarQuery,
  type KitAvatar,
  type KitBanner,
  type Platform,
} from "./kit";

const renderUrl = (id: string, query = "") => `/api/render/${id}.jpg${query ? `?${query}` : ""}`;
/** 1×, the exact size the platform asks for, as a download. */
const downloadUrl = (id: string, query = "") => renderUrl(id, [query, "scale=1", "download=1"].filter(Boolean).join("&"));
const avatarSrc = (avatar: KitAvatar) => renderUrl(AVATAR_ID, avatarQuery(avatar));
const thumbUrl = (id: string) => `/image-projects/${id}/thumb.jpg`;

/**
 * Renders are fetched past the browser's copy: the render API lets a browser keep a JPG for a day, but the same link
 * renders the design as it is now, so after a deploy a kept copy is out of date. "no-cache" asks the server every
 * time (its own cache makes that cheap) and puts the answer back in the browser's cache, so a link to the same render
 * opened afterwards is current too.
 */
const fetchRender = (href: string) => fetch(href, { cache: "no-cache" });

/** A render as an object URL, fetched fresh; the plain link if the fetch fails. */
function useFreshSrc(href: string): string | undefined {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    let cancelled = false;
    let url: string | undefined;
    setSrc(undefined);
    fetchRender(href)
      .then((response) => (response.ok ? response.blob() : Promise.reject(new Error(String(response.status)))))
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setSrc(url);
      })
      .catch(() => {
        if (!cancelled) setSrc(href);
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [href]);
  return src;
}

/** An <img> of a render, fetched fresh. */
function RenderImg({ src, ...props }: Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & { src: string }) {
  return <img {...props} src={useFreshSrc(src)} />;
}

/** The avatar on the company Page and X previews: the dark one (the personal profile shows Jason's photo). */
const PREVIEW_AVATAR = AVATARS[0];

const PLATFORM_LOGOS: Record<Platform, Icon> = { linkedin: LinkedinLogo, x: XLogo };

/** A section's title, after the logo of each platform it's for. */
function SectionTitle({ platforms, children }: { platforms: Platform[]; children: string }) {
  return (
    <h2 className="flex items-center gap-2 text-lg md:text-xl">
      {platforms.map((platform) => {
        const Logo = PLATFORM_LOGOS[platform];
        return <Logo key={platform} aria-hidden size={24} weight="fill" className="shrink-0" />;
      })}
      {children}
    </h2>
  );
}

/**
 * Saves under the kit's own file name (the render API names every avatar avatar-massive.jpg). If the fetch fails,
 * the link downloads as usual.
 */
async function saveAs(event: ReactMouseEvent<HTMLAnchorElement>, href: string, fileName: string) {
  event.preventDefault();
  try {
    const response = await fetchRender(href);
    if (!response.ok) throw new Error(String(response.status));
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    window.location.href = href;
  }
}

const downloadButton =
  "inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90";

function Download({ href, file, small }: { href: string; file: string; small?: boolean }) {
  return (
    <a
      href={href}
      download={file}
      onClick={(e) => saveAs(e, href, file)}
      className={`${downloadButton} ${small ? "px-3 py-1.5 text-xs" : ""}`}
    >
      <DownloadSimple size={small ? 14 : 16} weight="bold" />
      Download JPG
    </a>
  );
}

/**
 * The banner as a profile shows it on desktop: the photo (Jason's on a person's profile, a link to Team Photo, else
 * the dark avatar) or a Page's logo over the bottom-left, ringed in the page's colour, then the name under it. Sizes
 * are fractions of the banner's width, so it scales with the preview (padding in % is relative to the width too).
 */
function ProfilePreview({ banner }: { banner: KitBanner }) {
  const { photo, width, height } = banner;
  const aspect = height / width;
  // How far the photo hangs below the banner, as a fraction of the banner's width.
  const overhang = Math.max(0, photo.top * aspect + photo.size + photo.ring - aspect);
  const spot: CSSProperties = {
    left: `${photo.left * 100}%`,
    top: `${photo.top * 100}%`,
    width: `${photo.size * 100}%`,
    borderRadius: photo.shape === "circle" ? "50%" : "8%",
    boxShadow: `0 0 0 ${photo.ring * 100}cqw var(--surface)`,
  };
  return (
    <div className="overflow-hidden rounded-lg border border-border-subtle bg-surface">
      <div className="relative" style={{ containerType: "inline-size" }}>
        <a href={renderUrl(banner.id)} target="_blank" rel="noreferrer" title="Open the banner full size" className="block">
          <RenderImg
            src={renderUrl(banner.id)}
            alt={banner.name}
            width={width}
            height={height}
            className="block h-auto w-full bg-surface-2"
            style={{ aspectRatio: `${width} / ${height}` }}
          />
        </a>
        {banner.person ? (
          <Link
            to="/team-photo"
            className="group absolute aspect-square overflow-hidden"
            style={{ ...spot, background: PERSON_PHOTO.ground }}
          >
            <img src={PERSON_PHOTO.src} alt="" className="block h-full w-full object-cover" />
            {/* On hover or keyboard focus; it's the link's name either way */}
            <span className="absolute inset-0 flex items-center justify-center bg-black/65 p-[14%] text-center text-sm font-semibold leading-tight text-balance text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              Get your profile picture here
            </span>
          </Link>
        ) : (
          <RenderImg
            src={avatarSrc(PREVIEW_AVATAR)}
            alt=""
            className="absolute aspect-square bg-surface-2 object-cover"
            style={spot}
          />
        )}
      </div>
      <div
        className="space-y-1.5 pr-4 pb-4"
        style={{ paddingTop: `calc(${overhang * 100}% + 0.75rem)`, paddingLeft: `max(1rem, ${photo.left * 100}%)` }}
      >
        <span className="block text-base font-bold text-text-primary">{banner.profileName}</span>
        {/* Stand-ins for the headline and details under the name */}
        <span aria-hidden className="block h-2 w-1/2 max-w-xs rounded-full bg-surface-2" />
        <span aria-hidden className="block h-2 w-1/3 max-w-[12rem] rounded-full bg-surface-2" />
      </div>
    </div>
  );
}

const sectionId = (id: string) => `kit-${id}`;

const sectionClass = "border-t border-border-subtle px-3 py-5 first:border-t-0 md:px-6 md:py-7";

function BannerSection({ banner }: { banner: KitBanner }) {
  return (
    <section id={sectionId(banner.section)} className={sectionClass}>
      <SectionTitle platforms={[banner.platform]}>{banner.name}</SectionTitle>
      <div className="mt-4 space-y-4">
        <ProfilePreview banner={banner} />
        <div className="flex justify-end">
          <Download href={downloadUrl(banner.id)} file={banner.file} />
        </div>
      </div>
    </section>
  );
}

function AvatarCard({ avatar }: { avatar: KitAvatar }) {
  const query = avatarQuery(avatar);
  return (
    <figure className="space-y-2 rounded-lg border border-border-subtle bg-surface p-2">
      <a href={avatarSrc(avatar)} target="_blank" rel="noreferrer" title="Open it full size" className="relative block">
        <RenderImg
          src={avatarSrc(avatar)}
          alt={`Massive avatar, ${avatar.name.toLowerCase()}`}
          width={AVATAR_SIZE}
          height={AVATAR_SIZE}
          className="block aspect-square h-auto w-full rounded-md bg-surface-2"
        />
        {/* The circle LinkedIn and X crop it to */}
        <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full border border-dashed border-brand-light/70" />
      </a>
      <figcaption className="flex items-center justify-between gap-2 px-1 pb-1">
        <span className="text-sm text-text-primary">{avatar.name}</span>
        <Download href={downloadUrl(AVATAR_ID, query)} file={avatar.file} small />
      </figcaption>
    </figure>
  );
}

function AvatarSection() {
  return (
    <section id={sectionId("avatars")} className={sectionClass}>
      <SectionTitle platforms={["linkedin", "x"]}>Avatars</SectionTitle>
      <div className="mt-4 grid max-w-xl grid-cols-2 gap-3">
        {AVATARS.map((avatar) => (
          <AvatarCard key={avatar.ground} avatar={avatar} />
        ))}
      </div>
    </section>
  );
}

const SECTIONS = [
  ...BANNERS.map((b) => ({ id: b.section, name: b.name, sub: `${b.width} × ${b.height}`, thumb: thumbUrl(b.id) })),
  { id: "avatars", name: "Avatars", sub: `${AVATARS.length} colours · ${AVATAR_SIZE} × ${AVATAR_SIZE}`, thumb: thumbUrl(AVATAR_ID) },
];

/** One entry per section, each a jump to it. `active` is the section in view. */
function SectionList({ active, onJump }: { active: string; onJump: (id: string) => void }) {
  return (
    <nav aria-label="Social media kit sections" className="p-2">
      {SECTIONS.map((section) => (
        <button
          key={section.id}
          onClick={() => onJump(section.id)}
          aria-current={section.id === active ? "location" : undefined}
          className={`flex w-full items-center gap-2.5 rounded-lg border px-2 py-1.5 text-left transition-colors ${
            section.id === active ? "border-brand/30 bg-surface-2" : "border-transparent hover:bg-surface-2"
          }`}
        >
          <span aria-hidden className="h-10 w-16 shrink-0 overflow-hidden rounded-md border border-border-subtle bg-surface-2">
            <img src={section.thumb} alt="" className="h-full w-full object-cover" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm text-text-primary">{section.name}</span>
            <span className="truncate text-xs text-text-dim">{section.sub}</span>
          </span>
        </button>
      ))}
    </nav>
  );
}

/**
 * Massive's banners for LinkedIn (a person's profile and the company Page) and X, shown as a profile shows them, and
 * the Massive avatar, dark or light. Everything downloads at the size the platform asks for.
 */
export default function App() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [active, setActive] = useState(SECTIONS[0].id);
  // State, not a ref: phones and desktop draw the main area in different trees, so it remounts.
  const [main, setMain] = useState<HTMLDivElement | null>(null);
  const [params, setParams] = useSearchParams();

  // A link to a section (?item=<id>, which a click in the list sets) opens on it, once.
  const linked = useRef(params.get("item"));
  useEffect(() => {
    const id = linked.current;
    if (!main || !id) return;
    linked.current = null;
    document.getElementById(sectionId(id))?.scrollIntoView({ block: "start" });
  }, [main]);

  // The section in view is the last one whose top is above a third of the way down, or the last one once the page
  // is scrolled to the bottom (it may be too short to reach that line).
  useEffect(() => {
    if (!main) return;
    const onScroll = () => {
      const line = main.getBoundingClientRect().top + main.clientHeight / 3;
      const atBottom = main.scrollTop > 0 && main.scrollTop + main.clientHeight >= main.scrollHeight - 2;
      let current = SECTIONS[0].id;
      for (const section of SECTIONS) {
        const top = document.getElementById(sectionId(section.id))?.getBoundingClientRect().top;
        if (top !== undefined && top <= line) current = section.id;
      }
      setActive(atBottom ? SECTIONS[SECTIONS.length - 1].id : current);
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
            <span className="font-mono text-xs font-semibold uppercase tracking-widest text-text-dim">Social Media Kit</span>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{list}</div>
        </div>
      }
      drawerTitle="Social Media Kit"
      drawerContent={list}
      drawerOpen={drawerOpen}
      onDrawerOpenChange={setDrawerOpen}
      editLabel="Sections"
      editIcon={ListBullets}
      editFullWidth
    >
      <div ref={setMain} className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        {/* One centred column, so the previews don't stretch across a wide window */}
        <div className="mx-auto w-full max-w-5xl">
          {BANNERS.map((banner) => (
            <BannerSection key={banner.id} banner={banner} />
          ))}
          <AvatarSection />
        </div>
      </div>
    </SidebarLayout>
  );
}
