// Copying the signature. Gmail's signature box takes pasted rich text, not code, and what pastes best is what the
// browser copies from a selection. So the signature is copied the way a person would: selected in the preview,
// then the browser's own copy.

/** Selects the whole preview, as ⌘A inside it would, and focuses it, so ⌘C copies it. */
export function selectPreview(frame: HTMLIFrameElement): Document | null {
  const doc = frame.contentDocument;
  if (!frame.contentWindow || !doc?.body) return null;
  frame.contentWindow.focus();
  doc.getSelection()?.selectAllChildren(doc.body);
  return doc;
}

/** Selects the preview and copies it, as ⌘C would. The selection stays, so ⌘C still works if this fails. */
export function copyPreview(frame: HTMLIFrameElement): boolean {
  const doc = selectPreview(frame);
  if (!doc) return false;
  try {
    return doc.execCommand("copy");
  } catch {
    return false;
  }
}

