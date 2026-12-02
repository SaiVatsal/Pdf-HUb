import {
  PDFDocument,
  PDFName,
  PDFDict,
  PDFArray,
  PDFString,
  PDFTextField,
  PDFCheckBox,
  StandardFonts,
  degrees,
  rgb,
} from "pdf-lib";
import { zipSync } from "fflate";
import { pageList, sizes, type Settings, type Output } from "./options";
const ink = rgb(0.07, 0.13, 0.23);
export async function loadPdf(data: Uint8Array) {
  if (data.byteLength > 24 * 1024 * 1024)
    throw Error("Each PDF must be under 24 MB.");
  const doc = await PDFDocument.load(data, { updateMetadata: false });
  if (!doc.getPageCount() || doc.getPageCount() > 300)
    throw Error("Choose a document with 1–300 pages.");
  return doc;
}
export async function pdfResult(doc: PDFDocument): Promise<Output> {
  const bytes = await doc.save();
  const check = await loadPdf(bytes);
  if (check.getPageCount() !== doc.getPageCount())
    throw Error("The generated PDF could not be verified.");
  return { bytes, type: "application/pdf", extension: "pdf" };
}
export async function processPdf(
  tool: string,
  inputs: Uint8Array[],
  opt: Settings,
): Promise<Output> {
  if (
    !inputs.length ||
    inputs.length > 40 ||
    inputs.reduce((n, b) => n + b.length, 0) > 48 * 1024 * 1024
  )
    throw Error("Choose up to 40 files and 48 MB total.");
  const doc = await loadPdf(inputs[0]),
    count = doc.getPageCount(),
    all = doc.getPageIndices();
  const chosen = pageList(opt.pages, count),
    selected = new Set(chosen);
  if (tool === "properties") {
    const data = {
      title: doc.getTitle(),
      author: doc.getAuthor(),
      subject: doc.getSubject(),
      pageCount: count,
      pages: doc
        .getPages()
        .map((p) => ({ ...p.getSize(), rotation: p.getRotation().angle })),
    };
    return {
      bytes: new TextEncoder().encode(JSON.stringify(data, null, 2)),
      type: "application/json",
      extension: "json",
    };
  }
  if (tool === "metadata") {
    const info = doc.context.trailerInfo.Info;
    if (info) {
      const dict = doc.context.lookup(info, PDFDict);
      for (const key of dict.keys()) dict.delete(key);
    }
    doc.catalog.delete(PDFName.of("Metadata"));
  } else if (tool === "split") {
    const files: Record<string, Uint8Array> = {};
    for (const [i] of all.entries()) {
      const out = await PDFDocument.create();
      out.addPage((await out.copyPages(doc, [i]))[0]);
      files["page-" + (i + 1) + ".pdf"] = (await pdfResult(out)).bytes;
    }
    return {
      bytes: zipSync(files, { level: 0 }),
      type: "application/zip",
      extension: "zip",
    };
  } else if (
    [
      "merge",
      "extract",
      "remove",
      "reorder",
      "reverse",
      "duplicate",
      "insert",
      "alternate",
    ].includes(tool)
  ) {
    const output = await PDFDocument.create();
    async function append(source: PDFDocument, indexes: number[]) {
      if (output.getPageCount() + indexes.length > 300)
        throw Error("Output exceeds 300 pages.");
      for (const page of await output.copyPages(source, indexes))
        output.addPage(page);
    }
    if (tool === "merge") {
      for (const [i, bytes] of inputs.entries()) {
        const src = i === 0 ? doc : await loadPdf(bytes);
        await append(src, src.getPageIndices());
      }
    } else if (tool === "insert" || tool === "alternate") {
      if (inputs.length !== 2) throw Error("Select exactly two PDFs.");
      const second = await loadPdf(inputs[1]);
      if (tool === "insert") {
        if (opt.after > count)
          throw Error("Insertion point is outside this document.");
        await append(doc, all.slice(0, opt.after));
        await append(second, second.getPageIndices());
        await append(doc, all.slice(opt.after));
      } else {
        for (let i = 0; i < Math.max(count, second.getPageCount()); i++) {
          if (i < count) await append(doc, [i]);
          if (i < second.getPageCount()) await append(second, [i]);
        }
      }
    } else {
      if (
        tool === "reorder" &&
        (chosen.length !== count || selected.size !== count)
      )
        throw Error("Include every page exactly once.");
      const sequence =
        tool === "remove"
          ? all.filter((i) => !selected.has(i))
          : tool === "reverse"
            ? all.reverse()
            : tool === "duplicate"
              ? all.flatMap((i) => (selected.has(i) ? [i, i] : [i]))
              : chosen;
      if (!sequence.length) throw Error("Keep at least one page.");
      await append(doc, sequence);
    }
    return pdfResult(output);
  } else if (tool === "fill") {
    let values: unknown;
    try {
      values = JSON.parse(opt.text);
    } catch {
      throw Error("Enter a JSON object of field names and values.");
    }
    if (!values || typeof values !== "object" || Array.isArray(values))
      throw Error("Enter field names and values.");
    const form = doc.getForm();
    for (const [key, value] of Object.entries(values)) {
      const field = form.getField(key);
      if (field instanceof PDFTextField && typeof value === "string")
        field.setText(value);
      else if (field instanceof PDFCheckBox && typeof value === "boolean")
        value ? field.check() : field.uncheck();
      else throw Error("Unsupported field or value for " + key);
    }
  } else {
    const imageTool = ["image", "image-watermark", "signature"].includes(tool);
    if (imageTool && inputs.length !== 2)
      throw Error("Choose the PDF first, followed by a JPEG or PNG.");
    const img = imageTool
      ? inputs[1][0] === 137
        ? await doc.embedPng(inputs[1])
        : await doc.embedJpg(inputs[1])
      : null;
    const font = await doc.embedFont(StandardFonts.Helvetica);
    for (const i of selected) {
      const p = doc.getPage(i),
        { width: w, height: h } = p.getSize();
      if (tool === "rotate")
        p.setRotation(degrees((p.getRotation().angle + opt.angle) % 360));
      else if (tool === "crop") {
        const box = p.getCropBox(),
          m = opt.margin;
        if (m * 2 >= Math.min(box.width, box.height))
          throw Error("The margin removes the entire page.");
        p.setCropBox(
          box.x + m,
          box.y + m,
          box.width - 2 * m,
          box.height - 2 * m,
        );
      } else if (tool === "resize") {
        const [width, height] = sizes[opt.size] || sizes.A4;
        const scale = Math.min(width / w, height / h);
        p.scale(scale, scale);
        p.translateContent((width - w * scale) / 2, (height - h * scale) / 2);
        p.setSize(width, height);
      } else if (tool === "note") {
        if (!opt.text.trim()) throw Error("Enter note text.");
        const annot = doc.context.obj({
          Type: "Annot",
          Subtype: "Text",
          Rect: [opt.x, opt.y, opt.x + 20, opt.y + 20],
          Contents: PDFString.of(opt.text),
          Name: "Note",
          F: 4,
        });
        let annots = p.node.lookupMaybe(PDFName.of("Annots"), PDFArray);
        if (!annots) {
          annots = doc.context.obj([]);
          p.node.set(PDFName.of("Annots"), annots);
        }
        annots.push(doc.context.register(annot));
      } else if (tool === "highlight")
        p.drawRectangle({
          x: opt.x,
          y: opt.y,
          width: opt.width,
          height: opt.height,
          color: rgb(1, 0.86, 0.1),
          opacity: 0.34,
        });
      else if (tool === "underline")
        p.drawLine({
          start: { x: opt.x, y: opt.y },
          end: { x: opt.x + opt.width, y: opt.y },
          thickness: 1.3,
          color: ink,
        });
      else if (tool === "draw" || tool === "draw-signature") {
        if (!opt.strokes.some((stroke) => stroke.length > 1))
          throw Error("Draw a line or signature first.");
        for (const stroke of opt.strokes) {
          for (let j = 1; j < stroke.length; j++) {
            const position = ([x, y]: number[]) => ({
              x: opt.x + x * opt.width,
              y: opt.y + (1 - y) * opt.height,
            });
            p.drawLine({
              start: position(stroke[j - 1]),
              end: position(stroke[j]),
              thickness: 1.7,
              color: ink,
            });
          }
        }
      } else if (img) {
        p.drawImage(img, {
          x: opt.x,
          y: opt.y,
          width: opt.width,
          height: (opt.width * img.height) / img.width,
          opacity: tool === "image-watermark" ? 0.35 : 1,
        });
      } else if (tool === "shape")
        p.drawRectangle({
          x: opt.x,
          y: opt.y,
          width: opt.width,
          height: opt.height,
          borderColor: ink,
          borderWidth: 2,
        });
      else if (["numbers", "header", "text", "watermark"].includes(tool)) {
        const text = tool === "numbers" ? String(i + 1) : opt.text.trim();
        const footer = tool === "header" ? opt.footer.trim() : "";
        if (!text && !footer) throw Error("Enter text for the overlay.");
        try {
          font.encodeText(text);
          if (footer) font.encodeText(footer);
        } catch {
          throw Error("This overlay font supports Western European text only.");
        }
        if (footer) p.drawText(footer, { x: opt.x, y: 20, size: opt.fontSize, font, color: ink });
        if (text) p.drawText(text, {
          x:
            tool === "numbers"
              ? (w - font.widthOfTextAtSize(text, opt.fontSize)) / 2
              : opt.x,
          y: tool === "numbers" ? 20 : tool === "header" ? h - 30 : opt.y,
          size: opt.fontSize,
          font,
          color: ink,
          opacity: tool === "watermark" ? 0.3 : 1,
        });
      } else throw Error("Unknown PDF operation.");
    }
  }
  return pdfResult(doc);
}
