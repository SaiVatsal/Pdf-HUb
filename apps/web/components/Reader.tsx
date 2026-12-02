"use client";
import { useState, useEffect, useRef } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { open } from "@/lib/render";
export function Reader({ file, show = false }: { file: File; show?: boolean }) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null),
    [index, setIndex] = useState(1),
    [zoom, setZoom] = useState(1),
    [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null),
    frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let alive = true;
    let src: PDFDocumentProxy | undefined;
    open(file)
      .then(async (d) => {
        src = d;
        if (alive) setDoc(d);
        else await d.loadingTask.destroy();
      })
      .catch(() => {
        if (alive)
          setError(
            "Unable to preview this PDF. Check encryption and file integrity.",
          );
      });
    return () => {
      alive = false;
      void src?.loadingTask.destroy();
    };
  }, [file]);
  useEffect(() => {
    let gone = false;
    let task:
      | ReturnType<Awaited<ReturnType<PDFDocumentProxy["getPage"]>>["render"]>
      | undefined;
    (async () => {
      if (!doc || !canvas.current) return;
      const page = await doc.getPage(index);
      if (gone || !canvas.current) return;
      const base = page.getViewport({ scale: 1 }),
        view = page.getViewport({
          scale: Math.min(2400 / Math.max(base.width, base.height), zoom * 1.5),
        });
      const c = canvas.current;
      c.width = Math.ceil(view.width);
      c.height = Math.ceil(view.height);
      task = page.render({ canvas: c, viewport: view });
      await task.promise;
    })().catch(() => {
      if (!gone) setError("Page rendering failed.");
    });
    return () => {
      gone = true;
      task?.cancel();
    };
  }, [doc, index, zoom]);
  return (
    <div className="reader" ref={frame}>
      <div className="toolbar">
        <button disabled={index === 1} onClick={() => setIndex(index - 1)}>
          Previous
        </button>
        <span>
          {index} / {doc?.numPages || "…"}
        </span>
        <button
          disabled={!doc || index >= doc.numPages}
          onClick={() => setIndex(index + 1)}
        >
          Next
        </button>
        <label>
          Zoom{" "}
          <select
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
          >
            {[0.5, 1, 1.5, 2].map((n) => (
              <option value={n} key={n}>
                {n * 100}%
              </option>
            ))}
          </select>
        </label>
        {show && (
          <button
            onClick={() =>
              frame.current
                ?.requestFullscreen()
                .catch(() => setError("Fullscreen unavailable."))
            }
          >
            Present
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="canvasbox">
        <canvas
          style={{ width: zoom * 100 + "%" }}
          ref={canvas}
          aria-label={"Document page " + index}
        />
      </div>
    </div>
  );
}
