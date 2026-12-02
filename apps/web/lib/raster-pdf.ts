import { PDFDocument } from "pdf-lib";
import { open } from "./render";
import { pageList, type Settings } from "./options";
import { pdfResult } from "./pdf-engine";
export async function rebuild(
  file: File,
  tool: string,
  opt: Settings,
  signal: AbortSignal,
) {
  const source = await open(file);
  try {
    if (source.numPages > 100)
      throw Error("Image-based exports support up to 100 pages.");
    const selected = new Set(pageList(opt.pages, source.numPages)),
      [x, y, w, h] = opt.region;
    if (tool === "redact" && (x + w > 100 || y + h > 100))
      throw Error("The redaction must fit inside the page.");
    const attempts =
      tool === "target-compress"
        ? [
            [1.5, 0.82],
            [1.2, 0.65],
            [0.9, 0.5],
            [0.7, 0.38],
          ]
        : [[2, 0.95]];
    let best: Awaited<ReturnType<typeof pdfResult>> | undefined;
    for (const [scale, quality] of attempts) {
      const out = await PDFDocument.create();
      let used = 0;
      for (let i = 1; i <= source.numPages; i++) {
        signal.throwIfAborted();
        const p = await source.getPage(i),
          base = p.getViewport({ scale: 1 });
        const view = p.getViewport({
          scale: Math.min(scale, 2400 / Math.max(base.width, base.height)),
        });
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.ceil(view.width));
        canvas.height = Math.max(1, Math.ceil(view.height));
        await p.render({ canvas, viewport: view }).promise;
        const ctx = canvas.getContext("2d")!;
        if (tool === "redact" && selected.has(i - 1)) {
          ctx.fillStyle = "#000";
          ctx.fillRect(
            Math.floor((canvas.width * x) / 100),
            Math.floor((canvas.height * y) / 100),
            Math.ceil((canvas.width * w) / 100) + 1,
            Math.ceil((canvas.height * h) / 100) + 1,
          );
        }
        if (tool === "target-compress" && opt.gray) {
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
          for (let j = 0; j < img.data.length; j += 4) {
            const g = Math.round(
              img.data[j] * 0.299 +
                img.data[j + 1] * 0.587 +
                img.data[j + 2] * 0.114,
            );
            img.data[j] = img.data[j + 1] = img.data[j + 2] = g;
          }
          ctx.putImageData(img, 0, 0);
        }
        const blob = await new Promise<Blob | null>((ok) =>
          canvas.toBlob(ok, "image/jpeg", quality),
        );
        if (!blob) throw Error("Page rendering failed.");
        used += blob.size;
        if (used > 22 * 1048576)
          throw Error("Raster export exceeds memory budget.");
        const image = await out.embedJpg(await blob.arrayBuffer());
        out
          .addPage([base.width, base.height])
          .drawImage(image, {
            x: 0,
            y: 0,
            width: base.width,
            height: base.height,
          });
        canvas.width = 0;
        p.cleanup();
      }
      const candidate = await pdfResult(out);
      if (!best || candidate.bytes.length < best.bytes.length) best = candidate;
      if (
        tool !== "target-compress" ||
        best.bytes.length <= opt.targetKB * 1024
      )
        break;
    }
    return best!;
  } finally {
    await source.loadingTask.destroy();
  }
}
