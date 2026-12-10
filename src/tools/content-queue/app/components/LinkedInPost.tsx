import { useLayoutEffect, useRef, useState } from "react";
import {
  ChatText,
  DotsThree,
  GlobeHemisphereWest,
  PaperPlaneTilt,
  Repeat,
  ThumbsUp,
  X,
  type Icon,
} from "@phosphor-icons/react";

/** LinkedIn's own type and colours, not Massive's: this is their feed, as a post will look in it. */
export const LINKEDIN_FONT =
  '-apple-system, system-ui, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "Fira Sans", Ubuntu, Oxygen, "Oxygen Sans", Cantarell, "Droid Sans", "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Lucida Grande", Helvetica, Arial, sans-serif';
const TEXT = "rgba(0,0,0,0.9)";
const DIM = "rgba(0,0,0,0.6)";
const BLUE = "#0a66c2";
const RULE = "rgb(140 140 140 / 0.2)";

/** The draft as LinkedIn sets it: its line breaks kept, links and hashtags in blue. */
function Commentary({ text }: { text: string }) {
  return (
    <>
      {text.split(/(https?:\/\/\S+|#[\p{L}\p{N}_]+)/u).map((part, i) =>
        i % 2 ? (
          <span key={i} style={{ color: BLUE, fontWeight: 600 }}>
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}

/** Three lines, then "…more", as the feed shows a post until it's opened. */
function ClampedText({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [overflows, setOverflows] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    const measure = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text, open]);

  return (
    <div className="relative px-4 pt-2" style={{ fontSize: 14, lineHeight: "20px", color: TEXT }}>
      <div
        ref={ref}
        className="whitespace-pre-wrap break-words"
        // Cut at three lines without the browser's own ellipsis: "…more" stands in for it.
        style={open ? undefined : { maxHeight: 60, overflow: "hidden" }}
      >
        <Commentary text={text} />
      </div>
      {overflows && !open && (
        <button
          onClick={() => setOpen(true)}
          className="absolute bottom-0 right-4 bg-white pl-1 hover:underline"
          style={{ color: DIM, fontSize: 14, lineHeight: "20px" }}
        >
          …more
        </button>
      )}
    </div>
  );
}

function Avatar({ src, name }: { src: string | null; name: string }) {
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2);
  return (
    <span
      className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full"
      style={{ background: "#e9e5df", color: DIM, fontSize: 16, fontWeight: 600 }}
    >
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : initials}
    </span>
  );
}

/** An image goes full width, down to 4:5 at the tallest. */
function PostImage({ src, onError }: { src: string; onError: () => void }) {
  const [tall, setTall] = useState(false);
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onLoad={(e) => setTall(e.currentTarget.naturalHeight / e.currentTarget.naturalWidth > 1.25)}
      onError={onError}
      className="mt-2 block w-full object-cover"
      style={tall ? { aspectRatio: "4 / 5" } : undefined}
    />
  );
}

const ACTIONS: [Icon, string][] = [
  [ThumbsUp, "Like"],
  [ChatText, "Comment"],
  [Repeat, "Repost"],
  [PaperPlaneTilt, "Send"],
];

/** A post in LinkedIn's light feed, as it will look once it's out: nobody has reacted to it yet. */
export function LinkedInPost({
  name,
  headline,
  profile,
  avatar,
  age,
  text,
  image,
  onImageError,
}: {
  name: string;
  headline: string;
  profile: string | null;
  avatar: string | null;
  age: string;
  text: string;
  image: string | null;
  onImageError: () => void;
}) {
  return (
    <article
      // theme-base.css gives every element Outfit: inside the card, everything takes LinkedIn's.
      className="w-full overflow-hidden bg-white sm:rounded-lg [&_*]:[font-family:inherit]"
      style={{ fontFamily: LINKEDIN_FONT, boxShadow: `0 0 0 1px ${RULE}`, color: TEXT }}
    >
      <div className="flex items-start gap-2 px-4 pt-3">
        <a href={profile ?? undefined} target="_blank" rel="noreferrer" className="shrink-0">
          <Avatar src={avatar} name={name} />
        </a>
        <div className="min-w-0 flex-1">
          <a
            href={profile ?? undefined}
            target="_blank"
            rel="noreferrer"
            className="block truncate hover:underline"
            style={{ fontSize: 14, lineHeight: "20px", fontWeight: 600, color: TEXT, textDecorationColor: BLUE }}
          >
            {name}
          </a>
          {headline && (
            <p className="truncate" style={{ fontSize: 12, lineHeight: "16px", color: DIM }}>
              {headline}
            </p>
          )}
          <p className="flex items-center gap-1" style={{ fontSize: 12, lineHeight: "16px", color: DIM }}>
            {age} •
            <GlobeHemisphereWest size={14} weight="fill" />
          </p>
        </div>
        <span className="-mr-1 flex shrink-0 items-center" style={{ color: DIM }}>
          <span className="p-1">
            <DotsThree size={24} weight="bold" />
          </span>
          <span className="p-1">
            <X size={20} />
          </span>
        </span>
      </div>

      <ClampedText text={text} />
      {image ? <PostImage key={image} src={image} onError={onImageError} /> : <div className="h-2" />}

      <div className="mx-4 flex items-center justify-between py-1" style={{ borderTop: `1px solid ${RULE}`, marginTop: 4 }}>
        {ACTIONS.map(([ActionIcon, label]) => (
          <span
            key={label}
            className="flex flex-1 items-center justify-center gap-1 rounded px-2 py-2.5 hover:bg-black/[0.08]"
            style={{ color: DIM, fontSize: 14, fontWeight: 600 }}
          >
            <ActionIcon size={20} />
            <span className="hidden min-[400px]:inline">{label}</span>
          </span>
        ))}
      </div>
    </article>
  );
}
