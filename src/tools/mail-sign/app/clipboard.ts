// Copying the signature. Gmail's signature box takes pasted rich text, not code, so the signature goes on the
// clipboard as HTML (with plain text beside it, for places that only take text).

/** The old route, for browsers that block the Clipboard API: a copy event that sets the data itself. */
function copyByEvent(data: Record<string, string>): boolean {
  const onCopy = (event: ClipboardEvent) => {
    if (!event.clipboardData) return;
    for (const [type, value] of Object.entries(data)) event.clipboardData.setData(type, value);
    event.preventDefault();
  };
  document.addEventListener("copy", onCopy);
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.removeEventListener("copy", onCopy);
  }
}

/** Copies HTML as rich text, so it pastes as the rendered signature. */
export async function copyRich(html: string, text: string): Promise<boolean> {
  if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined" && window.isSecureContext) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/html": new Blob([html], { type: "text/html" }),
          "text/plain": new Blob([text], { type: "text/plain" }),
        }),
      ]);
      return true;
    } catch {
      // Falls through to the copy event.
    }
  }
  return copyByEvent({ "text/html": html, "text/plain": text });
}

/** Copies plain text (the HTML code, or the phone apps' text signature). */
export async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Falls through to the copy event.
    }
  }
  return copyByEvent({ "text/plain": text });
}
