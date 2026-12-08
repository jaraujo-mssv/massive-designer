import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowSquareOut,
  Check,
  CopySimple,
  DownloadSimple,
  LinkedinLogo,
  PencilSimple,
  X,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { sidebarInputClass } from "@/shared/components/SidebarLayout";
import { cellOf, cellUrl, dateLabel, fileUrl, METHODS, type Post } from "../state";
import { Face, FlagPills, LinkedInPill, StatePill, Tier } from "./pills";

const button =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-surface-2 px-3 py-2 text-xs font-semibold text-text-primary transition-colors hover:border-brand hover:text-brand-light";
const heading = "text-xs font-semibold uppercase tracking-widest text-text-dim";

export async function copy(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${what} copied`);
  } catch {
    toast.error("The browser didn't allow copying");
  }
}

/** Text from the sheet, with its links made clickable. */
function SheetText({ text }: { text: string }) {
  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-text-mid">
      {text.split(/(https?:\/\/\S+)/g).map((part, i) =>
        /^https?:\/\//.test(part) ? (
          <a key={i} href={part} target="_blank" rel="noreferrer" className="text-brand-light underline">
            {part.length > 60 ? `${part.slice(0, 57)}…` : part}
          </a>
        ) : (
          part
        ),
      )}
    </p>
  );
}

function Section({ title, text }: { title: string; text: string | undefined }) {
  if (!text) return null;
  return (
    <section className="space-y-1.5">
      <h3 className={heading}>{title}</h3>
      <SheetText text={text} />
    </section>
  );
}

/** A field saved on Enter or when you leave it. */
function SavedField({
  label,
  value,
  placeholder,
  onSave,
}: {
  label: string;
  value: string;
  placeholder: string;
  onSave: (value: string) => Promise<boolean>;
}) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const save = async () => {
    if (text.trim() === value) return;
    if (!(await onSave(text.trim()))) setText(value);
  };
  return (
    <label className="block space-y-1.5">
      <span className={`block ${heading}`}>{label}</span>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        placeholder={placeholder}
        className={sidebarInputClass}
      />
    </label>
  );
}

export function PostPanel({
  post,
  today,
  faceOf,
  isMobile,
  onClose,
  onSave,
}: {
  post: Post;
  today: Date;
  faceOf: (author: string) => string | null;
  isMobile: boolean;
  onClose: () => void;
  onSave: (key: string, patch: { drive?: string; blocker?: string; accept?: boolean }) => Promise<boolean>;
}) {
  const { plan } = post;
  const hasFile = plan.file && post.state !== "make" && post.state !== "blocked" && post.state !== "none";
  const method = METHODS.find((m) => m.id === plan.method);
  const asset = /^https?:/.test(post.asset) ? post.asset : "";
  const link = plan.drive ?? asset;

  return (
    <div className={isMobile ? "" : "w-[30rem] shrink-0 overflow-y-auto border-l border-border-subtle bg-surface"}>
      <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-border-subtle bg-surface px-4 py-3">
        {isMobile && (
          <button onClick={onClose} aria-label="Back to the list" className="-ml-1 p-1 text-text-mid">
            <ArrowLeft size={18} />
          </button>
        )}
        <Face src={faceOf(post.author)} name={post.author} size={32} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-text-primary">{post.author}</p>
          <p className="truncate text-xs text-text-dim">
            {post.sheet.name} {post.row} · {post.week || "No week"} · post {post.post}
          </p>
        </div>
        {!isMobile && (
          <button onClick={onClose} aria-label="Close" className="rounded p-1 text-text-dim hover:text-text-primary">
            <X size={16} weight="bold" />
          </button>
        )}
      </div>

      <div className="space-y-5 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatePill state={post.state} />
          <FlagPills post={post} />
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-dim">
          <Tier tier={post.tier} />
          <span title={post.scheduled}>{post.when ? dateLabel(post, today) : "No date"}</span>
        </div>

        {plan.linkedin && (
          <section className="space-y-2.5 rounded-xl border border-[#0a66c2]/40 bg-[#0a66c2]/10 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className={`flex-1 ${heading}`}>On LinkedIn</h3>
              <LinkedInPill linkedin={plan.linkedin} />
            </div>
            {plan.linkedin.note && <p className="text-sm leading-relaxed text-text-mid">{plan.linkedin.note}</p>}
            <div className="flex flex-wrap items-center gap-2">
              <a href={plan.linkedin.url} target="_blank" rel="noreferrer" className={button}>
                <LinkedinLogo size={14} weight="fill" /> Open the post
              </a>
              <span className="text-xs text-text-dim">
                Checked{" "}
                {new Date(`${plan.linkedin.checked}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
              </span>
            </div>
          </section>
        )}

        <section className="space-y-3 rounded-xl border border-border-subtle bg-bg p-3">
          {hasFile ? (
            <a href={fileUrl(plan.file!)} target="_blank" rel="noreferrer" title="Open it full size" className="block">
              <img src={fileUrl(plan.file!, { w: 900 })} alt="" className="w-full rounded-lg" />
            </a>
          ) : plan.project && (post.state === "linked" || post.state === "posted") ? (
            <img src={`/image-projects/${plan.project}/thumb.jpg`} alt="" className="w-full rounded-lg" />
          ) : (
            <p className="py-6 text-center text-sm text-text-dim">
              {post.state === "linked" || post.state === "link" || (post.state === "posted" && link)
                ? "The image is on Drive."
                : post.state === "posted"
                  ? "No image of ours here."
                  : post.state === "none"
                    ? "This post has no image."
                    : "No image here yet."}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {hasFile && (
              <a href={fileUrl(plan.file!, { download: true })} className={button}>
                <DownloadSimple size={14} weight="bold" /> Download
              </a>
            )}
            {plan.project && (
              <a href={`/images?template=${plan.project}`} className={button}>
                <PencilSimple size={14} weight="bold" /> Edit in Images
              </a>
            )}
            {link && (
              <button onClick={() => copy(link, "Link")} className={button}>
                <CopySimple size={14} weight="bold" /> Copy link
              </button>
            )}
            <a href={cellUrl(post)} target="_blank" rel="noreferrer" className={button}>
              <ArrowSquareOut size={14} weight="bold" /> Open cell {cellOf(post)}
            </a>
          </div>
          {!asset && post.state !== "none" && post.state !== "posted" && (
            <SavedField
              label="Drive link"
              value={plan.drive ?? ""}
              placeholder="Paste the link once it's uploaded"
              onSave={(drive) => onSave(post.key, { drive })}
            />
          )}
        </section>

        {post.flags.includes("changed") && (
          <div className="flex items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
            <span className="flex-1">The draft changed after this image was made. Read it again below.</span>
            <button onClick={() => onSave(post.key, { accept: true })} className={button}>
              <Check size={14} weight="bold" /> Still fits
            </button>
          </div>
        )}

        {(method || plan.concept) && (
          <section className="space-y-1.5">
            <h3 className={heading}>Image</h3>
            <p className="text-sm leading-relaxed text-text-mid">
              {method && (
                <b title={method.hint} className="font-semibold text-text-primary">
                  {method.label}.{" "}
                </b>
              )}
              {plan.concept}
            </p>
          </section>
        )}
        <Section title="Note" text={plan.note} />
        {post.state !== "linked" && post.state !== "none" && post.state !== "posted" && (
          <SavedField
            label="Waiting for"
            value={plan.blocker ?? ""}
            placeholder="What it needs before it can go on"
            onSave={(blocker) => onSave(post.key, { blocker })}
          />
        )}
        <Section title="Draft" text={post.draft} />
        <Section title="Media" text={post.media} />
        <Section title="Asset" text={asset ? "" : post.asset} />
        <Section title="Reviewer notes" text={post.reviewerNotes} />
        <Section title="Author notes" text={post.authorNotes} />
        <Section title="Sources" text={post.source} />
        <Section title="Why this tier" text={post.why} />
      </div>
    </div>
  );
}
