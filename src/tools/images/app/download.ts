// Saving images: the editor's file names, and the gallery's download of every selected image.
import { saveFile } from "@/shared/utils/saveFile";
import { renderProject } from "./exportImage";
import { storedValues } from "./hooks/useFieldValues";
import type { ImageProject } from "./types";

export const fileName = (title: string) => `${title.replace(/[\\/:*?"<>|]+/g, "-").trim()}.jpg`;

/**
 * Renders the images one after another, each as its own Download JPG would give it (this browser's edits included),
 * and saves them: one image as a JPG, more as a ZIP. An image that fails doesn't stop the rest; the ones that
 * failed are returned. Aborting saves nothing.
 */
export async function downloadImages(
  projects: ImageProject[],
  { signal, onProgress }: { signal: AbortSignal; onProgress: (done: number) => void },
): Promise<ImageProject[]> {
  const files = new Map<string, Blob>();
  const failed: ImageProject[] = [];
  for (const [i, project] of projects.entries()) {
    onProgress(i);
    try {
      const blob = await renderProject(project, storedValues(project), signal);
      const name = fileName(project.title);
      files.set(files.has(name) ? fileName(`${project.title} (${project.id})`) : name, blob);
    } catch (err) {
      signal.throwIfAborted();
      console.error(`Exporting ${project.id} failed`, err);
      failed.push(project);
    }
  }
  onProgress(projects.length);

  if (projects.length === 1) {
    for (const [name, blob] of files) await saveFile(blob, name);
  } else if (files.size) {
    const { default: JSZip } = await import("jszip");
    const zip = new JSZip();
    for (const [name, blob] of files) zip.file(name, blob);
    // Stored, not compressed (the default): JPGs don't get any smaller.
    const archive = await zip.generateAsync({ type: "blob" });
    signal.throwIfAborted();
    await saveFile(archive, `Massive images (${files.size}).zip`);
  }
  return failed;
}
