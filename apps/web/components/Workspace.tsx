"use client";
import { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import {
  UploadCloud,
  File,
  Trash2,
  Copy,
  RotateCw,
  ChevronUp,
  ChevronDown,
  Download,
  SlidersHorizontal,
} from "lucide-react";
import type { Tool } from "@/lib/catalog";
import { settings, type Input, type Output } from "@/lib/options";
import { SheetPreview } from "./SheetPreview";
import { Controls } from "./Settings";
const Reader = dynamic(() => import("./Reader").then((m) => m.Reader), {
  ssr: false,
});
type Item = Input & { id: string; url: string };
const overlay = ["image", "image-watermark", "signature"];
function formatBytes(n: number) {
  return n >= 1048576
    ? (n / 1048576).toFixed(1) + " MB"
    : Math.ceil(n / 1024) + " KB";
}
export function Workspace({ tool }: { tool: Tool }) {
  const [items, setItems] = useState<Item[]>([]),
    [options, setOptions] = useState(() => settings.parse({})),
    [filename, setFilename] = useState("document");
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [error, setError] = useState(""),
    [result, setResult] = useState<{
      url: string;
      filename: string;
      size?: number;
    } | null>(null);
  const input = useRef<HTMLInputElement>(null),
    urls = useRef(new Set<string>()),
    worker = useRef<Worker | null>(null),
    abort = useRef<AbortController | null>(null),
    drag = useRef("");
  const image = tool.slug === "image-to-pdf",
    read = ["reader", "slideshow"].includes(tool.slug);
  const multi =
    image ||
    tool.slug === "batch" ||
    ["merge", "insert", "alternate", ...overlay].includes(tool.slug);
  useEffect(() => {
    const ownedUrls = urls.current;
    return () => {
      worker.current?.terminate();
      abort.current?.abort();
      ownedUrls.forEach(URL.revokeObjectURL);
    };
  }, []);
  function invalidate() {
    setError("");
    setMessage("");
    setResult(null);
  }
  function select(files: globalThis.File[]) {
    invalidate();
    if (!files.length) return;
    const selected = multi
      ? [...items.map((x) => x.file), ...files]
      : files.slice(0, 1);
    if (
      selected.length > 40 ||
      selected.some((f) => !f.size || f.size > 24 * 1048576) ||
      selected.reduce((n, f) => n + f.size, 0) > 48 * 1048576
    ) {
      setError("Choose up to 40 non-empty files, 24 MB each and 48 MB total.");
      return;
    }
    const added = (multi ? files : files.slice(0, 1)).map((file) => {
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      return { id: crypto.randomUUID(), file, url, rotation: 0, crop: 0 };
    });
    setItems(multi ? [...items, ...added] : added);
  }
  function move(id: string, to: number) {
    const arr = [...items],
      i = arr.findIndex((a) => a.id === id);
    if (i < 0 || to < 0 || to >= arr.length) return;
    arr.splice(to, 0, arr.splice(i, 1)[0]);
    invalidate();
    setItems(arr);
  }
  function edit(id: string, change: Partial<Item>) {
    invalidate();
    setItems(items.map((i) => (i.id === id ? { ...i, ...change } : i)));
  }
  function cancel() {
    abort.current?.abort();
    worker.current?.terminate();
    setBusy(false);
    setMessage("Cancelled.");
  }
  async function run() {
    if (!items.length || busy) return;
    invalidate();
    setBusy(true);
    const controller = new AbortController();
    abort.current = controller;
    const signal = controller.signal;
    try {
      setMessage("Processing on this device…");
      let output: Output;
      if (["pdf-to-png", "pdf-to-jpg", "pdf-to-webp"].includes(tool.slug))
        output = await (
          await import("@/lib/render")
        ).renderPages(items[0].file, tool.slug.split("-").pop()!, signal);
      else if (["pdf-to-text", "pdf-to-markdown"].includes(tool.slug))
        output = await (
          await import("@/lib/render")
        ).extractText(items[0].file, tool.slug === "pdf-to-markdown", signal);
      else if (
        ["flatten", "redact", "target-compress", "remove-active"].includes(
          tool.slug,
        )
      )
        output = await (
          await import("@/lib/raster-pdf")
        ).rebuild(items[0].file, tool.slug, settings.parse(options), signal);
      else
        output = await new Promise<Output>((resolve, reject) => {
          const w = new Worker(
            new URL("../lib/convert.worker.ts", import.meta.url),
          );
          worker.current = w;
          signal.addEventListener(
            "abort",
            () => {
              w.terminate();
              reject(Error("Cancelled."));
            },
            { once: true },
          );
          w.onmessage = ({ data }) => {
            w.terminate();
            data.error ? reject(Error(data.error)) : resolve(data.result);
          };
          w.onerror = () => {
            w.terminate();
            reject(Error("The processing worker failed."));
          };
          w.postMessage({
            slug: tool.slug,
            inputs: items.map(({ file, rotation, crop }) => ({
              file,
              rotation,
              crop,
            })),
            options: settings.parse(options),
          });
        });
      signal.throwIfAborted();
      const blob = new Blob([new Uint8Array(output.bytes)], {
          type: output.type,
        }),
        url = URL.createObjectURL(blob);
      urls.current.add(url);
      setResult({
        url,
        filename:
          (filename.replace(/[\\/:*?"<>|]/g, "-").trim() || "document") +
          "." +
          output.extension,
        size: blob.size,
      });
      if (!signal.aborted) setMessage("Your result is ready.");
    } catch (e) {
      if (!signal.aborted) {
        setError(e instanceof Error ? e.message : "Processing failed.");
        setMessage("");
      }
    } finally {
      if (!signal.aborted) setBusy(false);
    }
  }
  const accepts = image
    ? "image/jpeg,image/png,image/webp,image/bmp"
    : overlay.includes(tool.slug)
      ? "application/pdf,image/jpeg,image/png"
      : tool.slug === "txt-to-pdf"
        ? ".txt,text/plain"
        : "application/pdf";
  return (
    <div className="workgrid">
      <section className="panel">
        <div className="sectionrow">
          <h2>Source files</h2>
          {items.length > 0 && <span>{items.length} selected</span>}
        </div>
        <button
          className="drop"
          disabled={busy}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            select([...e.dataTransfer.files]);
          }}
          onClick={() => input.current?.click()}
        >
          <span className="uploadicon">
            <UploadCloud />
          </span>
          <strong>{image ? "Choose images" : "Choose files"}</strong>
          <small>
            {image ? "JPEG, PNG, WebP or BMP" : "Select from your device"} · or
            drag and drop
          </small>
        </button>
        <input
          ref={input}
          type="file"
          aria-label="Source files"
          hidden
          accept={accepts}
          multiple={multi}
          onChange={(e) => {
            select([...(e.target.files || [])]);
            e.target.value = "";
          }}
        />
        <fieldset disabled={busy} className="filelist">
          {items.map((item, i) => (
            <div
              className="filerow"
              key={item.id}
              draggable={!busy}
              onDragStart={() => (drag.current = item.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                move(drag.current, i);
              }}
            >
              {item.file.type.startsWith("image/") ? (
                <Image
                  unoptimized
                  width={45}
                  height={45}
                  className="thumb"
                  src={item.url}
                  alt=""
                  style={{ transform: "rotate(" + item.rotation + "deg)" }}
                />
              ) : (
                <File size={24} />
              )}
              <div className="filetitle">
                <strong>{item.file.name}</strong>
                <small>{formatBytes(item.file.size)}</small>
              </div>
              <div className="rowbuttons">
                {multi && (
                  <>
                    <button
                      aria-label="Move up"
                      disabled={!i}
                      onClick={() => move(item.id, i - 1)}
                    >
                      <ChevronUp />
                    </button>
                    <button
                      aria-label="Move down"
                      disabled={i === items.length - 1}
                      onClick={() => move(item.id, i + 1)}
                    >
                      <ChevronDown />
                    </button>
                  </>
                )}
                {image && (
                  <>
                    <button
                      aria-label="Rotate image"
                      onClick={() =>
                        edit(item.id, { rotation: (item.rotation + 90) % 360 })
                      }
                    >
                      <RotateCw />
                    </button>
                    <button
                      aria-label="Duplicate image"
                      onClick={() => {
                        if (items.length >= 40) {
                          setError("Limit of 40 images.");
                          return;
                        }
                        invalidate();
                        setItems([
                          ...items.slice(0, i + 1),
                          { ...item, id: crypto.randomUUID() },
                          ...items.slice(i + 1),
                        ]);
                      }}
                    >
                      <Copy />
                    </button>
                  </>
                )}
                <button
                  aria-label="Remove file"
                  onClick={() => {
                    invalidate();
                    setItems(items.filter((x) => x.id !== item.id));
                  }}
                >
                  <Trash2 />
                </button>
              </div>
              {image && (
                <label className="crop">
                  Center crop{" "}
                  <input
                    type="range"
                    min="0"
                    max="70"
                    step="5"
                    value={item.crop}
                    onChange={(e) =>
                      edit(item.id, { crop: Number(e.target.value) })
                    }
                  />
                  {item.crop}%
                </label>
              )}
            </div>
          ))}
        </fieldset>
        {image && items.length > 0 && (
          <SheetPreview items={items} options={options} />
        )}
        {items[0] &&
          (read ||
            (!image &&
              items[0].file.type === "application/pdf" &&
              !["unlock", "protect"].includes(tool.slug))) && (
            <details open={read}>
              <summary>Page preview</summary>
              <Reader
                key={items[0].id}
                file={items[0].file}
                show={tool.slug === "slideshow"}
              />
            </details>
          )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </section>
      {!read && (
        <aside className="panel settings">
          <h2>
            <SlidersHorizontal size={19} /> Output settings
          </h2>
          <fieldset disabled={busy}>
            <Controls
              slug={tool.slug}
              value={options}
              onChange={(v) => {
                invalidate();
                setOptions(v);
              }}
            />
            <label>
              Output filename
              <input
                value={filename}
                onChange={(e) => {
                  invalidate();
                  setFilename(e.target.value);
                }}
              />
            </label>
          </fieldset>
          <p className="hint">
            {image
              ? "Images stay on this device. Exports flatten transparency onto white and remove image metadata."
              : "Rewriting a PDF can invalidate signatures and change interactive fields. Keep the original."}
          </p>
          <button
            className="primary wide"
            disabled={!items.length || busy}
            onClick={run}
          >
            {image ? "Create PDF" : "Process files"}
          </button>
          {busy && (
            <button className="secondary wide" onClick={cancel}>
              Cancel
            </button>
          )}
          <p role="status">{message}</p>
          {result && (
            <a
              className="primary wide"
              download={result.filename}
              href={result.url}
            >
              <Download size={18} />
              Download{result.size ? " · " + formatBytes(result.size) : ""}
            </a>
          )}
          {result &&
            ["compress", "target-compress"].includes(tool.slug) &&
            result.size && (
              <p>
                {formatBytes(items[0].file.size)} → {formatBytes(result.size)} (
                {Math.round((1 - result.size / items[0].file.size) * 100)}%
                smaller)
              </p>
            )}
        </aside>
      )}
    </div>
  );
}
