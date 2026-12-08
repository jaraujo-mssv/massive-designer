import {
  ArrowsClockwise,
  CheckCircle,
  Clock,
  HandPalm,
  ImageSquare,
  Link as LinkIcon,
  LinkedinLogo,
  MinusCircle,
  PaintBrush,
  TextAa,
  UploadSimple,
  type Icon,
} from "@phosphor-icons/react";
import type { LinkedInPost } from "../../types";
import { LINKEDIN_IMAGE, STATES, type FlagId, type ImageState, type Post } from "../state";

export const STATE_STYLE: Record<ImageState, { icon: Icon; text: string; chip: string }> = {
  make: { icon: PaintBrush, text: "text-brand-light", chip: "border-brand/40 bg-brand/10 text-brand-light" },
  blocked: { icon: HandPalm, text: "text-amber-300", chip: "border-amber-500/40 bg-amber-500/10 text-amber-200" },
  upload: { icon: UploadSimple, text: "text-sky-300", chip: "border-sky-500/40 bg-sky-500/10 text-sky-200" },
  link: { icon: LinkIcon, text: "text-violet-300", chip: "border-violet-500/40 bg-violet-500/10 text-violet-200" },
  linked: { icon: CheckCircle, text: "text-emerald-300", chip: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200" },
  posted: { icon: LinkedinLogo, text: "text-[#70b5f9]", chip: "border-[#0a66c2]/60 bg-[#0a66c2]/15 text-[#9cc9fb]" },
  none: { icon: MinusCircle, text: "text-text-dim", chip: "border-border-subtle bg-surface-2 text-text-dim" },
};

const LINKEDIN_STYLE: Record<LinkedInPost["image"], { icon: Icon; chip: string }> = {
  ours: { icon: CheckCircle, chip: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200" },
  other: { icon: ImageSquare, chip: "border-amber-500/40 bg-amber-500/10 text-amber-200" },
  none: { icon: TextAa, chip: "border-border-subtle bg-surface-2 text-text-dim" },
};

/** What went out with a live post: our image, another one, or none. */
export function LinkedInPill({ linkedin }: { linkedin: LinkedInPost }) {
  const { icon: Icon, chip } = LINKEDIN_STYLE[linkedin.image];
  const { label, hint } = LINKEDIN_IMAGE[linkedin.image];
  return (
    <span title={linkedin.note ? `${hint}. ${linkedin.note}` : hint} className={`${pill} ${chip}`}>
      <Icon size={12} weight="fill" />
      {label}
    </span>
  );
}

const pill = "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[0.7rem] font-semibold";

export function StatePill({ state }: { state: ImageState }) {
  const { icon: Icon, chip } = STATE_STYLE[state];
  return (
    <span className={`${pill} ${chip}`}>
      <Icon size={12} weight="fill" />
      {STATES.find((s) => s.id === state)?.label}
    </span>
  );
}

const FLAGS: Record<FlagId, { icon: Icon; label: string; title: string; className: string }> = {
  due: {
    icon: Clock,
    label: "Due soon",
    title: "Scheduled in the next three days, and Asset has no link yet",
    className: "border-red-500/50 bg-red-500/15 text-red-200",
  },
  changed: {
    icon: ArrowsClockwise,
    label: "Draft changed",
    title: "The draft changed after its image was made",
    className: "border-amber-500/40 bg-amber-500/10 text-amber-200",
  },
};

export function FlagPills({ post }: { post: Post }) {
  return (
    <>
      {post.flags.map((id) => {
        const { icon: Icon, label, title, className } = FLAGS[id];
        return (
          <span key={id} title={title} className={`${pill} ${className}`}>
            <Icon size={12} weight="fill" />
            {label}
          </span>
        );
      })}
    </>
  );
}

const TIER_DOT: Record<string, string> = { Green: "bg-emerald-400", Yellow: "bg-amber-400", Red: "bg-red-500" };

export function Tier({ tier }: { tier: string }) {
  if (!tier) return null;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span className={`h-2 w-2 rounded-full ${TIER_DOT[tier] ?? "bg-text-dim"}`} />
      {tier}
    </span>
  );
}

export function Face({ src, name, size = 28 }: { src: string | null; name: string; size?: number }) {
  return (
    <span
      title={name}
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#ffd9c7] text-[0.6rem] font-semibold text-[#1a1b2a]"
    >
      {src ? (
        <img src={src} alt="" className="h-full w-full object-cover object-top" />
      ) : (
        name
          .split(" ")
          .map((w) => w[0])
          .join("")
          .slice(0, 2)
      )}
    </span>
  );
}
