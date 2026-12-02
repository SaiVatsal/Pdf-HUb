import { PDFDocument } from "pdf-lib";
import { sizes, type Input, type Settings } from "./options";
import { pdfResult } from "./pdf-engine";
export function sheet(opt: Settings, w: number, h: number): [number, number] {
  let [width, height] =
    opt.size === "Custom"
      ? [opt.width, opt.height]
      : opt.size === "Original"
        ? [w * 0.75, h * 0.75]
        : sizes[opt.size];
  const landscape =
    opt.orientation === "Landscape" || (opt.orientation === "Auto" && w > h);
  if (width > height !== landscape) [width, height] = [height, width];
  return [width, height];
}
async function raster(input: Input, opt: Settings, cellRatio?: number) {
  const bitmap = await createImageBitmap(input.file, {
    imageOrientation: "from-image",
  });
  try {
    if (bitmap.width * bitmap.height > 40_000_000)
      throw Error("This image exceeds 40 megapixels.");
    const crop = 1 - input.crop / 100,
      sw = Math.max(1, bitmap.width * crop),
      sh = Math.max(1, bitmap.height * crop);
    const swapped = input.rotation % 180 !== 0;
    let width = swapped ? sh : sw,
      height = swapped ? sw : sh;
    const shrink = Math.min(1, 3000 / Math.max(width, height));
    width = Math.max(1, Math.round(width * shrink));
    height = Math.max(1, Math.round(height * shrink));
    const canvas = new OffscreenCanvas(width, height),
      ctx = canvas.getContext("2d");
    if (!ctx) throw Error("Image processing is unavailable in this browser.");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, width, height);
    ctx.translate(width / 2, height / 2);
    ctx.rotate((input.rotation * Math.PI) / 180);
    const dw = swapped ? height : width,
      dh = swapped ? width : height;
    ctx.drawImage(
      bitmap,
      (bitmap.width - sw) / 2,
      (bitmap.height - sh) / 2,
      sw,
      sh,
      -dw / 2,
      -dh / 2,
      dw,
      dh,
    );
    let surface = canvas;
    if (opt.fit === "Fill" && cellRatio) {
      const cw = Math.max(1, Math.round(Math.min(width, height * cellRatio))),
        ch = Math.max(1, Math.round(Math.min(height, width / cellRatio)));
      surface = new OffscreenCanvas(cw, ch);
      surface
        .getContext("2d")!
        .drawImage(
          canvas,
          (width - cw) / 2,
          (height - ch) / 2,
          cw,
          ch,
          0,
          0,
          cw,
          ch,
        );
    }
    const blob = await surface.convertToBlob({
      type: "image/jpeg",
      quality: opt.quality,
    });
    return {
      bytes: await blob.arrayBuffer(),
      width: swapped ? sh : sw,
      height: swapped ? sw : sh,
    };
  } finally {
    bitmap.close();
  }
}
export async function imagesToPdf(inputs: Input[], opt: Settings) {
  const doc = await PDFDocument.create();
  const columns = opt.perPage === 4 ? 2 : 1,
    rows = opt.perPage / columns;
  for (let start = 0; start < inputs.length; start += opt.perPage) {
    const first = await createImageBitmap(inputs[start].file);
    const swapped = inputs[start].rotation % 180 !== 0;
    const [w, h] = sheet(
      opt,
      swapped ? first.height : first.width,
      swapped ? first.width : first.height,
    );
    first.close();
    if (Math.min(w, h) <= 2 * opt.margin)
      throw Error("Choose a smaller margin or a larger page.");
    const page = doc.addPage([w, h]),
      cw = (w - 2 * opt.margin) / columns,
      ch = (h - 2 * opt.margin) / rows;
    for (let j = 0; j < opt.perPage && start + j < inputs.length; j++) {
      const item = inputs[start + j];
      let img;
      if (opt.original) {
        if (
          item.crop ||
          item.rotation ||
          opt.fit !== "Fit" ||
          !["image/png", "image/jpeg"].includes(item.file.type)
        )
          throw Error(
            "Original embedding needs an uncropped, unrotated JPEG or PNG in Fit mode.",
          );
        const bytes = await item.file.arrayBuffer();
        if (
          item.file.type === "image/jpeg" &&
          new TextDecoder("latin1")
            .decode(bytes.slice(0, 131072))
            .includes("Exif")
        )
          throw Error(
            "Choose JPEG quality export to normalize EXIF orientation and remove metadata.",
          );
        img =
          item.file.type === "image/png"
            ? await doc.embedPng(bytes)
            : await doc.embedJpg(bytes);
      } else {
        const data = await raster(item, opt, cw / ch);
        img = await doc.embedJpg(data.bytes);
      }
      const ratio = Math.min(cw / img.width, ch / img.height);
      const width = img.width * ratio,
        height = img.height * ratio;
      page.drawImage(img, {
        x: opt.margin + (j % columns) * cw + (cw - width) / 2,
        y:
          h -
          opt.margin -
          (Math.floor(j / columns) + 1) * ch +
          (ch - height) / 2,
        width,
        height,
      });
    }
  }
  return pdfResult(doc);
}
