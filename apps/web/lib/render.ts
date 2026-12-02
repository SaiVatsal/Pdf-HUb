import { zipSync } from "fflate";
export async function extractText(
  file: File,
  markdown: boolean,
  signal: AbortSignal,
) {
  const doc = await open(file);
  const parts: string[] = [];
  let characters = 0;
  let hasText = false;
  try {
    if (doc.numPages > 300)
      throw Error("Choose a document with up to 300 pages.");
    for (let i = 1; i <= doc.numPages; i++) {
      signal.throwIfAborted();
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const text = content.items
        .map((item) =>
          "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "",
        )
        .join("")
        .trim();
      characters += text.length;
      if (characters > 4_000_000)
        throw Error("Text export exceeds the device limit.");
      hasText ||= text.length > 0;
      parts.push(markdown ? "## Page " + i + "\n\n" + text : text);
      page.cleanup();
    }
    if (!hasText) throw Error("This PDF has no selectable text.");
    return {
      bytes: new TextEncoder().encode(parts.join("\n\n")),
      extension: markdown ? "md" : "txt",
      type: markdown ? "text/markdown" : "text/plain",
    };
  } finally {
    await doc.loadingTask.destroy();
  }
}
export async function open(file: File) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/vendor/pdf.worker.min.mjs";
  return pdfjs.getDocument({
    data: await file.arrayBuffer(),
    enableXfa: false,
    cMapUrl: "/vendor/cmaps/",
    cMapPacked: true,
    standardFontDataUrl: "/vendor/standard_fonts/",
    wasmUrl: "/vendor/wasm/",
    iccUrl: "/vendor/iccs/",
    useSystemFonts: true,
    stopAtErrors: true,
  }).promise;
}
export async function renderPages(
  file: File,
  format: string,
  signal: AbortSignal,
) {
  const pdf = await open(file);
  const files: Record<string, Uint8Array> = {};
  let total = 0;
  try {
    if (pdf.numPages > 150) throw Error("Render up to 150 pages at a time.");
    for (let i = 1; i <= pdf.numPages; i++) {
      signal.throwIfAborted();
      const page = await pdf.getPage(i),
        base = page.getViewport({ scale: 1 }),
        view = page.getViewport({
          scale: Math.min(2, 2000 / Math.max(base.width, base.height)),
        });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(view.width);
      canvas.height = Math.ceil(view.height);
      await page.render({ canvas, viewport: view }).promise;
      const type = format === "jpg" ? "image/jpeg" : "image/" + format;
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, type, 0.88),
      );
      if (!blob || blob.type !== type)
        throw Error("Your browser cannot encode this image format.");
      total += blob.size;
      if (total > 64 * 1024 * 1024)
        throw Error("The rendered archive exceeds 64 MB.");
      files["page-" + i + "." + format] = new Uint8Array(
        await blob.arrayBuffer(),
      );
      canvas.width = 0;
      page.cleanup();
    }
    return {
      bytes: zipSync(files, { level: 0 }),
      type: "application/zip",
      extension: "zip",
    };
  } finally {
    await pdf.loadingTask.destroy();
  }
}
