import { PDFDocument, StandardFonts } from "pdf-lib";
import { runPipeline } from "./workflows";
import { imagesToPdf } from "./image-engine";
import { processPdf, pdfResult } from "./pdf-engine";
import { settings, type Input } from "./options";
self.onmessage = async ({
  data,
}: {
  data: { slug: string; inputs: Input[]; options: unknown };
}) => {
  try {
    const opt = settings.parse(data.options);
    let result;
    if (data.slug === "image-to-pdf")
      result = await imagesToPdf(data.inputs, opt);
    else if (data.slug === "txt-to-pdf") {
      if (data.inputs[0].file.size > 100000)
        throw Error("Text files are limited to 100 KB.");
      const text = await data.inputs[0].file.text(),
        doc = await PDFDocument.create(),
        font = await doc.embedFont(StandardFonts.Courier);
      let page = doc.addPage([595, 842]),
        y = 790;
      for (const line of text
        .replace(/\r/g, "")
        .replace(/\t/g, "    ")
        .split("\n")) {
        for (const segment of line.match(/.{1,80}/gu) || [""]) {
          if (y < 42) {
            page = doc.addPage([595, 842]);
            y = 790;
          }
          page.drawText(segment, { x: 36, y, font, size: 10 });
          y -= 14;
        }
      }
      result = await pdfResult(doc);
    } else if (["batch", "workflow"].includes(data.slug))
      result = await runPipeline(
        await Promise.all(
          data.inputs.map(
            async (i) => new Uint8Array(await i.file.arrayBuffer()),
          ),
        ),
        opt.steps,
        opt,
        data.slug === "batch",
      );
    else
      result = await processPdf(
        data.slug,
        await Promise.all(
          data.inputs.map(
            async (i) => new Uint8Array(await i.file.arrayBuffer()),
          ),
        ),
        opt,
      );
    self.postMessage({ result });
  } catch (error) {
    self.postMessage({
      error:
        error instanceof Error ? error.message : "Document processing failed.",
    });
  }
};
