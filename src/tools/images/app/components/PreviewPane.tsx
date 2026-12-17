import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useFitScale } from "@/shared/canvas/useFitScale";
import { exportCanvas, sendFields, type KitMessage } from "../exportImage";
import type { FieldValues, ImageProject } from "../types";
import { CanvasEdit, type CanvasEditHandlers } from "./CanvasEdit";

export interface PreviewHandle {
  /** The image as a 2× JPEG blob, once the page has applied the current values. */
  exportJpg: () => Promise<Blob>;
}

interface PreviewPaneProps {
  project: ImageProject;
  values: FieldValues;
  /** Click-to-edit on the image; leave out to make it read-only (e.g. while exporting). */
  edit?: CanvasEditHandlers;
}

/**
 * The project's page in a same-origin iframe at its native size, scaled to fit.
 * Field values go to the page's image-kit by postMessage; the export captures the
 * page's #canvas straight from the iframe's document, so its own fonts and styles come along.
 */
export const PreviewPane = forwardRef<PreviewHandle, PreviewPaneProps>(function PreviewPane({ project, values, edit }, ref) {
  const areaRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const [version, setVersion] = useState(0);
  const applied = useRef<(() => void)[]>([]);
  const scale = useFitScale(areaRef, project.width, project.height);

  // The field keeps a linked photo's original URL; the page gets it through the image proxy.
  const send = useCallback((v: FieldValues) => sendFields(frameRef.current, project, v), [project]);

  useEffect(() => {
    setReady(false);
    const onMessage = (e: MessageEvent<KitMessage>) => {
      if (e.origin !== window.location.origin || e.source !== frameRef.current?.contentWindow) return;
      if (e.data?.type === "image-kit:ready") setReady(true);
      if (e.data?.type === "image-kit:applied") {
        applied.current.splice(0).forEach((done) => done());
        setVersion((v) => v + 1);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [project.id]);

  useEffect(() => {
    if (ready) send(values);
  }, [ready, values, send]);

  useImperativeHandle(
    ref,
    () => ({
      exportJpg: async () => {
        const doc = frameRef.current?.contentDocument;
        if (!doc || !ready) throw new Error("The image hasn't loaded yet.");
        // Re-send the values and wait until the page has applied them (fonts, images, onFields).
        await new Promise<void>((done) => {
          applied.current.push(done);
          send(values);
        });
        return exportCanvas(doc, project);
      },
    }),
    [ready, send, values, project],
  );

  return (
    <div ref={areaRef} className="flex-1 min-w-0 min-h-0 flex items-center justify-center p-4 md:p-8 overflow-hidden">
      <div
        className="relative shrink-0 rounded-md overflow-hidden shadow-2xl ring-1 ring-border-subtle bg-black"
        style={{ width: project.width * scale, height: project.height * scale }}
      >
        <iframe
          ref={frameRef}
          key={project.id}
          src={project.path ?? undefined}
          title={project.title}
          tabIndex={-1}
          className="absolute left-0 top-0 border-0 pointer-events-none"
          style={{
            width: project.width,
            height: project.height,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            opacity: ready ? 1 : 0,
            transition: "opacity 0.2s",
          }}
        />
        {!ready && (
          <div className="absolute inset-0 flex items-center justify-center text-xs font-mono text-text-dim">Loading…</div>
        )}
        {ready && edit && (
          <CanvasEdit
            key={`edit:${project.id}`}
            frameRef={frameRef}
            project={project}
            values={values}
            scale={scale}
            version={version}
            {...edit}
          />
        )}
      </div>
    </div>
  );
});
