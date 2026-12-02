import { useEffect, useId, useMemo, useState } from "react";
import { Check, Copy, PencilSimple } from "@phosphor-icons/react";
import { Toaster, toast } from "sonner";
import { SidebarColumn, SidebarLayout, sidebarHeadingClass, sidebarInputClass } from "@/shared/components/SidebarLayout";
import { SITE_URL } from "@/tools/images/params";
import { copyRich, copyText } from "./clipboard";
import {
  EMPTY,
  GMAIL_LIMIT,
  fieldErrors,
  signatureHtml,
  signatureText,
  type FieldId,
  type Fields,
} from "./signature";

const STORAGE_KEY = "mail-sign:fields";

/** The form, kept in this browser. Reads and writes are wrapped: storage can be off or full. */
function useFields() {
  const [fields, setFields] = useState<Fields>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Partial<Record<FieldId, unknown>>;
      const read = { ...EMPTY };
      for (const id of Object.keys(EMPTY) as FieldId[]) if (typeof saved[id] === "string") read[id] = saved[id];
      return read;
    } catch {
      return EMPTY;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fields));
    } catch {
      // Not kept; it still works for this visit.
    }
  }, [fields]);
  return [fields, setFields] as const;
}

/**
 * What gets copied links the logo from the live site. The dev server's preview links its own copy, so the
 * logo shows before it's deployed.
 */
const PREVIEW_BASE = import.meta.env.DEV ? window.location.origin : SITE_URL;

function TextField({
  id,
  label,
  fields,
  onChange,
  errors,
  placeholder,
  hint,
  type = "text",
  autoComplete,
}: {
  id: FieldId;
  label: string;
  fields: Fields;
  onChange: (id: FieldId, value: string) => void;
  errors: Partial<Record<FieldId, string>>;
  placeholder?: string;
  hint?: string;
  type?: "text" | "email" | "tel";
  autoComplete?: string;
}) {
  const inputId = useId();
  const noteId = useId();
  const error = errors[id];
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={inputId} className="mb-1.5 block text-sm text-text-mid">
        {label}
      </label>
      <input
        id={inputId}
        type={type}
        value={fields[id]}
        onChange={(e) => onChange(id, e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        spellCheck={false}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? noteId : undefined}
        className={`${sidebarInputClass} ${error ? "border-brand" : ""}`}
      />
      {note && (
        <p id={noteId} className={`mt-1 text-xs ${error ? "text-brand-light" : "text-text-dim"}`}>
          {note}
        </p>
      )}
    </div>
  );
}

/** A copy button that turns into "Copied" for two seconds. */
function CopyButton({
  label,
  onCopy,
  primary = false,
  disabled = false,
}: {
  label: string;
  onCopy: () => Promise<boolean>;
  primary?: boolean;
  disabled?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (await onCopy()) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      disabled={disabled}
      className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-opacity disabled:opacity-50 ${
        primary
          ? "w-full bg-brand text-white hover:opacity-90"
          : "border border-border-subtle bg-surface-2 text-text-primary hover:border-brand hover:text-brand-light"
      }`}
    >
      {copied ? <Check size={16} weight="bold" /> : <Copy size={16} />}
      {copied ? "Copied" : label}
    </button>
  );
}

/** The signature on a white message, in an iframe so the app's CSS can't change how it looks. */
function Preview({ html }: { html: string }) {
  const [height, setHeight] = useState(150);
  const doc = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#ffffff}body{padding:28px 24px}</style></head><body>${html}</body></html>`;
  return (
    <iframe
      title="Signature preview"
      srcDoc={doc}
      onLoad={(e) => {
        const body = e.currentTarget.contentDocument?.body;
        if (body) setHeight(body.scrollHeight);
      }}
      style={{ height }}
      className="block w-full rounded-xl border border-border-subtle bg-white"
    />
  );
}

const sectionClass = "border-t border-border-subtle px-4 py-6 first:border-t-0 md:px-6 md:py-7";
const preClass =
  "max-h-80 overflow-auto rounded-lg border border-border-subtle bg-surface p-3 text-[13px] leading-relaxed text-text-primary";

export default function App() {
  const [fields, setFields] = useFields();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const onChange = (id: FieldId, value: string) => setFields((f) => ({ ...f, [id]: value }));

  const errors = useMemo(() => fieldErrors(fields), [fields]);
  const html = useMemo(() => signatureHtml(fields, SITE_URL), [fields]);
  const previewHtml = useMemo(() => signatureHtml(fields, PREVIEW_BASE), [fields]);
  const text = useMemo(() => signatureText(fields), [fields]);
  const ready = fields.name.trim() !== "";

  const copied = (ok: boolean, what: string, then: string) => {
    if (ok) toast.success(`${what} copied`, { description: then });
    else toast.error(`Copying failed. Select the ${what.toLowerCase()} and copy it by hand.`);
    return ok;
  };
  const copySignature = async () =>
    copied(await copyRich(html, text), "Signature", "Paste it into Gmail: Settings → General → Signature.");
  const copyHtml = async () => copied(await copyText(html), "HTML", "Paste it where a mail app asks for code.");
  const copyPlain = async () => copied(await copyText(text), "Text", "Paste it into the Gmail app's signature setting.");

  const field = { fields, onChange, errors };
  const sections = (
    <>
      <p className="border-b border-border-subtle p-4 text-sm text-text-dim">
        Your Massive email signature. Fill in your details, copy it, and paste it into Gmail. Empty fields are left out.
      </p>
      <section className="space-y-3 border-b border-border-subtle p-4">
        <h3 className={sidebarHeadingClass}>You</h3>
        <TextField id="name" label="Name" placeholder="Jane Doe" autoComplete="name" {...field} />
        <TextField id="pronouns" label="Pronouns" placeholder="she/her" {...field} />
        <TextField id="title" label="Job title" placeholder="Head of Partnerships" autoComplete="organization-title" {...field} />
      </section>
      <section className="space-y-3 border-b border-border-subtle p-4">
        <h3 className={sidebarHeadingClass}>Contact</h3>
        <TextField id="email" label="Email" type="email" placeholder="name@joinmassive.com" autoComplete="email" {...field} />
        <TextField id="phone" label="Phone" type="tel" placeholder="+1 555 010 2030" autoComplete="tel" hint="Shown as you type it" {...field} />
      </section>
      <section className="space-y-3 p-4">
        <h3 className={sidebarHeadingClass}>Links</h3>
        <TextField id="linkedin" label="LinkedIn" placeholder="linkedin.com/in/…" hint="Empty: Massive's page" {...field} />
        <TextField id="x" label="X" placeholder="@handle" hint="Empty: Massive's account" {...field} />
        <TextField id="github" label="GitHub" placeholder="@username" hint="Empty: left out" {...field} />
        <TextField id="booking" label="Booking link" placeholder="cal.com/…" hint="Shown as Book a meeting. Empty: left out" {...field} />
      </section>
    </>
  );

  const copyButton = <CopyButton label="Copy signature" onCopy={copySignature} primary disabled={!ready} />;

  return (
    <SidebarLayout
      sidebar={
        <SidebarColumn
          toolName="Email Signature"
          footer={
            <>
              {copyButton}
              {!ready && <p className="text-center text-xs text-text-dim">Add your name to copy it.</p>}
            </>
          }
        >
          {sections}
        </SidebarColumn>
      }
      drawerTitle="Email Signature"
      drawerContent={sections}
      drawerOpen={drawerOpen}
      onDrawerOpenChange={setDrawerOpen}
      editLabel="Details"
      editIcon={PencilSimple}
      barAction={copyButton}
    >
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl">
          <section className={sectionClass}>
            <h2 className="text-lg md:text-xl">Preview</h2>
            <p className="mt-1 text-sm text-text-dim">
              As it shows under an email. Mail apps can't load web fonts, so it's in Outfit only where Outfit is
              installed, and in Helvetica or Arial everywhere else.
            </p>
            <div className="mt-4">
              <Preview html={previewHtml} />
            </div>
          </section>

          <section className={sectionClass}>
            <h2 className="text-lg md:text-xl">Set it up in Gmail</h2>
            <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-text-mid marker:text-text-dim">
              <li>
                <div className="flex flex-wrap items-center gap-3">
                  <span>Copy the signature.</span>
                  <CopyButton label="Copy signature" onCopy={copySignature} disabled={!ready} />
                </div>
              </li>
              <li>
                In Gmail on the web, open <strong className="text-text-primary">Settings</strong> (the gear, top right),
                then <strong className="text-text-primary">See all settings</strong>.
              </li>
              <li>
                On the <strong className="text-text-primary">General</strong> tab, scroll to{" "}
                <strong className="text-text-primary">Signature</strong> and click{" "}
                <strong className="text-text-primary">Create new</strong>. Name it, for example Massive.
              </li>
              <li>Click in the box beside it and paste (⌘V on a Mac, Ctrl+V on Windows). Don't retype or restyle it.</li>
              <li>
                Under <strong className="text-text-primary">Signature defaults</strong>, pick it for{" "}
                <strong className="text-text-primary">For new emails use</strong> and{" "}
                <strong className="text-text-primary">On reply/forward use</strong>. Optional: tick{" "}
                <strong className="text-text-primary">Insert signature before quoted text in replies</strong>, so it
                sits above the thread.
              </li>
              <li>
                Scroll to the bottom and click <strong className="text-text-primary">Save Changes</strong>.
              </li>
              <li>Send an email to yourself to check it, ideally opened on your phone too.</li>
            </ol>
            <p className="mt-4 text-sm leading-relaxed text-text-dim">
              <strong className="font-semibold text-text-mid">Apple Mail, Outlook and others:</strong> paste the copied
              signature into their signature setting the same way. For a tool that asks for code, use the HTML below.
            </p>
          </section>

          <section className={sectionClass}>
            <h2 className="text-lg md:text-xl">On your phone</h2>
            <p className="mt-1 text-sm leading-relaxed text-text-dim">
              The Gmail app has its own signature, in plain text only: Settings, your account, then{" "}
              <strong className="font-semibold text-text-mid">Signature settings</strong> on iPhone or{" "}
              <strong className="font-semibold text-text-mid">Mobile signature</strong> on Android. Paste this there.
            </p>
            {/* Text, not code: Outfit, not mono. */}
            <div className={`${preClass} mt-4 whitespace-pre-wrap break-words`}>{text}</div>
            <div className="mt-3 flex justify-end">
              <CopyButton label="Copy text" onCopy={copyPlain} disabled={!ready} />
            </div>
          </section>

          <section className={sectionClass}>
            <h2 className="text-lg md:text-xl">HTML</h2>
            <p className="mt-1 text-sm leading-relaxed text-text-dim">
              The same signature as code, for tools that take HTML. Gmail doesn't: paste the copied signature there
              instead. The logo is linked from{" "}
              <a href={SITE_URL} className="text-brand-light hover:underline" target="_blank" rel="noreferrer">
                {SITE_URL.replace(/^https:\/\//, "")}
              </a>
              .
            </p>
            <pre className={`${preClass} mt-4`}>
              <code className="font-mono">{html}</code>
            </pre>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <span className={`text-xs ${html.length > GMAIL_LIMIT ? "text-brand-light" : "text-text-dim"}`}>
                {html.length.toLocaleString("en-US")} of the {GMAIL_LIMIT.toLocaleString("en-US")} characters Gmail
                allows
              </span>
              <CopyButton label="Copy HTML" onCopy={copyHtml} disabled={!ready} />
            </div>
          </section>
        </div>
      </div>
      <Toaster position="top-center" richColors />
    </SidebarLayout>
  );
}
