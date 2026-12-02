"use client";
import { useEffect, useRef, useState } from "react";
import { sheet } from "@/lib/image-engine";
import type { Input, Settings } from "@/lib/options";
export function SheetPreview({
  items,
  options,
}: {
  items: Input[];
  options: Settings;
}) {
  const [index, setIndex] = useState(0),
    [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const count = Math.ceil(items.length / options.perPage),
    page = Math.min(index, count - 1);
  useEffect(() => {
    let live = true;
    const start = page * options.perPage;
    (async () => {
      if (start < 0 || !items[start]) return;
      const first = await createImageBitmap(items[start].file);
      const swap = items[start].rotation % 180 !== 0,
        [w, h] = sheet(
          options,
          swap ? first.height : first.width,
          swap ? first.width : first.height,
        );
      first.close();
      if (!live || !canvas.current) return;
      const scale = Math.min(550 / w, 440 / h),
        c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(w * scale));
      c.height = Math.max(1, Math.round(h * scale));
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.scale(scale, scale);
      const cols = options.perPage === 4 ? 2 : 1,
        rows = options.perPage / cols,
        m = options.margin,
        cw = (w - m * 2) / cols,
        ch = (h - m * 2) / rows;
      if (cw <= 0 || ch <= 0)
        throw Error("Reduce the margin to preview this layout.");
      for (let j = 0; j < options.perPage && start + j < items.length; j++) {
        const item = items[start + j],
          img = await createImageBitmap(item.file, {
            imageOrientation: "from-image",
          });
        try {
          if (!live) return;
          const fraction = 1 - item.crop / 100,
            sw = img.width * fraction,
            sh = img.height * fraction,
            swapped = item.rotation % 180 !== 0,
            ratio = (options.fit === "Fit" ? Math.min : Math.max)(
              cw / (swapped ? sh : sw),
              ch / (swapped ? sw : sh),
            );
          const x = m + (j % cols) * cw,
            y = m + Math.floor(j / cols) * ch;
          ctx.save();
          ctx.beginPath();
          ctx.rect(x, y, cw, ch);
          ctx.clip();
          ctx.translate(x + cw / 2, y + ch / 2);
          ctx.rotate((item.rotation * Math.PI) / 180);
          ctx.drawImage(
            img,
            (img.width - sw) / 2,
            (img.height - sh) / 2,
            sw,
            sh,
            (-sw * ratio) / 2,
            (-sh * ratio) / 2,
            sw * ratio,
            sh * ratio,
          );
          ctx.restore();
        } finally {
          img.close();
        }
      }
      if (live && canvas.current) {
        canvas.current.width = c.width;
        canvas.current.height = c.height;
        canvas.current.getContext("2d")!.drawImage(c, 0, 0);
        setError("");
      }
    })().catch(() => {
      if (live)
        setError("Preview unavailable. Check image format and page margins.");
    });
    return () => {
      live = false;
    };
  }, [items, options, page]);
  if (count === 0) return null;
  return (
    <section className="sheetpreview">
      <div className="toolbar">
        <strong>Page preview</strong>
        <button disabled={page <= 0} onClick={() => setIndex(page - 1)}>
          Previous
        </button>
        <span>
          {page + 1} / {count}
        </span>
        <button disabled={page + 1 >= count} onClick={() => setIndex(page + 1)}>
          Next
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <canvas ref={canvas} aria-label="Preview of the image layout" />
    </section>
  );
}
