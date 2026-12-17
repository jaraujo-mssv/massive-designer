// An image project's page as a JPG, rendered in this browser: from the editor's preview (components/PreviewPane.tsx)
// or, for a download of several images from the gallery, from a hidden iframe of its own.
import { domToJpeg } from "modern-screenshot";
import { proxyUrl } from "@/shared/utils/imageDataUrl";
import type { FieldValues, ImageProject } from "./types";

/** What an image page posts to its parent (public/image-projects/_lib/image-kit.js). */
export type KitMessage = { type: "image-kit:ready" } | { type: "image-kit:applied" };

/**
 * Sends field values to an image page. A photo from a link (an edit link's ?photo=https://…) goes in through the
 * image proxy, so it's same-origin and the export can read it rather than drawing a blank.
 */
export function sendFields(frame: HTMLIFrameElement | null, project: ImageProject, values: FieldValues) {
  const forPage = Object.fromEntries(
    Object.entries(values).map(([id, value]) => {
      const image = project.fields.some((f) => f.id === id && f.type === "image");
      return [id, image && typeof value === "string" && /^https?:\/\//i.test(value) ? proxyUrl(value) : value];
    }),
  );
  frame?.contentWindow?.postMessage({ type: "image-kit:fields", values: forPage }, window.location.origin);
}

/** The page's #canvas as a JPEG at the project's download scale. Its values must already be applied. */
export async function exportCanvas(doc: Document, project: ImageProject): Promise<Blob> {
  const canvas = doc.getElementById("canvas");
  if (!canvas) throw new Error("The image hasn't loaded yet.");
  // modern-screenshot resolves url()s in a <style> block against the hub's address, not the page's, so a
  // page's own @font-face (assets/fonts/…) fetched the hub's HTML and fell back to a system font. Make them
  // absolute first; once they are, this is a no-op.
  let rewrote = false;
  for (const style of doc.querySelectorAll("style")) {
    const css = style.textContent ?? "";
    const absolute = css.replace(
      /url\((['"]?)(?![a-z]+:|\/\/|#)([^'")]+)\1\)/gi,
      (_, quote: string, path: string) => `url(${quote}${new URL(path, doc.baseURI).href}${quote})`,
    );
    if (absolute !== css) {
      style.textContent = absolute;
      rewrote = true;
    }
  }
  if (rewrote) await doc.fonts.ready;
  // modern-screenshot paints backgroundColor over #canvas's own, so pass the page's colour (light pages
  // like the LinkedIn profile came out dark); the house ground only fills in for a transparent canvas.
  const own = doc.defaultView?.getComputedStyle(canvas).backgroundColor;
  const backgroundColor = own && own !== "transparent" && own !== "rgba(0, 0, 0, 0)" ? own : "#0a0a0f";
  const url = await domToJpeg(canvas, {
    width: project.width,
    height: project.height,
    scale: project.scale ?? 2,
    quality: 0.95,
    backgroundColor,
  });
  return (await fetch(url)).blob();
}

/** How long one image may take to load and apply its values, in seconds. */
const LOAD_TIMEOUT = 45;

/** Loads a project in a hidden iframe, applies the values and exports it. */
export async function renderProject(project: ImageProject, values: FieldValues, signal: AbortSignal): Promise<Blob> {
  signal.throwIfAborted();
  if (!project.path) throw new Error(`${project.title} hasn't been made yet.`);
  const frame = document.createElement("iframe");
  frame.src = project.path;
  frame.tabIndex = -1;
  frame.setAttribute("aria-hidden", "true");
  // Transparent rather than display: none or off the screen, where a page may not lay out, load fonts or draw.
  frame.style.cssText = `position:fixed;left:0;top:0;width:${project.width}px;height:${project.height}px;border:0;opacity:0;pointer-events:none;z-index:-1`;

  let stop = () => {};
  try {
    await new Promise<void>((done, fail) => {
      const onMessage = (e: MessageEvent<KitMessage>) => {
        if (e.origin !== window.location.origin || e.source !== frame.contentWindow) return;
        if (e.data?.type === "image-kit:ready") sendFields(frame, project, values);
        if (e.data?.type === "image-kit:applied") done();
      };
      const onAbort = () => fail(signal.reason);
      // Browsers pause pages in a background tab, so only the time it's in view counts.
      let seconds = 0;
      const timer = setInterval(() => {
        if (!document.hidden && ++seconds > LOAD_TIMEOUT) fail(new Error(`${project.title} took too long to load.`));
      }, 1000);
      window.addEventListener("message", onMessage);
      signal.addEventListener("abort", onAbort);
      stop = () => {
        clearInterval(timer);
        window.removeEventListener("message", onMessage);
        signal.removeEventListener("abort", onAbort);
      };
      document.body.append(frame);
    });
    const blob = await exportCanvas(frame.contentDocument!, project);
    signal.throwIfAborted();
    return blob;
  } finally {
    stop();
    frame.remove();
  }
}
