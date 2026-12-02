import { InkPad } from "./InkPad";
import { settings, type Settings as Values } from "@/lib/options";
export function Controls({
  slug,
  value,
  onChange,
}: {
  slug: string;
  value: Values;
  onChange: (v: Values) => void;
}) {
  const set = (key: keyof Values, v: string | number) =>
    onChange({ ...value, [key]: v });
  const num = (
    key: keyof Values,
    label: string,
    min = 0,
    max = 14000,
    step = 1,
  ) => (
    <label key={key}>
      {label}
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={String(value[key])}
        onChange={(e) => set(key, Number(e.target.value))}
      />
    </label>
  );
  const select = (
    key: keyof Values,
    label: string,
    items: (string | number)[],
  ) => (
    <label>
      {label}
      <select
        value={String(value[key])}
        onChange={(e) =>
          set(
            key,
            typeof settings.parse({})[key] === "number"
              ? Number(e.target.value)
              : e.target.value,
          )
        }
      >
        {items.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
  if (slug === "image-to-pdf")
    return (
      <div className="fields">
        {select("size", "Page size", [
          "A4",
          "A3",
          "A5",
          "A6",
          "Letter",
          "Legal",
          "Original",
          "Custom",
        ])}
        {value.size === "Custom" && (
          <>
            {num("width", "Width (pt)", 1)}
            {num("height", "Height (pt)", 1)}
          </>
        )}
        {select("orientation", "Orientation", [
          "Auto",
          "Portrait",
          "Landscape",
        ])}
        {num("margin", "Margin (pt)", 0, 200)}
        {select("fit", "Image placement", ["Fit", "Fill"])}
        {select("perPage", "Images per page", [1, 2, 4])}
        <label>
          <input
            type="checkbox"
            checked={value.original}
            onChange={(e) => onChange({ ...value, original: e.target.checked })}
          />{" "}
          Embed original JPEG or PNG
        </label>
        <label>
          JPEG quality · {Math.round(value.quality * 100)}%
          <input
            type="range"
            min=".1"
            max="1"
            step=".05"
            value={value.quality}
            onChange={(e) => set("quality", Number(e.target.value))}
          />
        </label>
      </div>
    );
  if (slug === "batch" || slug === "workflow")
    return (
      <div className="fields">
        {value.steps.map((step, i) => (
          <label key={i}>
            Operation {i + 1}
            <select
              value={step}
              onChange={(e) =>
                onChange({
                  ...value,
                  steps: value.steps.map((s, j) =>
                    i === j ? (e.target.value as typeof step) : s,
                  ),
                })
              }
            >
              {["reverse", "rotate", "numbers", "metadata"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        ))}
        {value.steps.includes("rotate") &&
          select("angle", "Rotation (degrees)", [90, 180, 270])}
        {value.steps.length < 5 && (
          <button
            className="secondary"
            onClick={() =>
              onChange({ ...value, steps: [...value.steps, "numbers"] })
            }
          >
            Add operation
          </button>
        )}
        {value.steps.length > 1 && (
          <button
            className="secondary"
            onClick={() =>
              onChange({ ...value, steps: value.steps.slice(0, -1) })
            }
          >
            Remove last operation
          </button>
        )}
      </div>
    );
  if (slug === "target-compress")
    return (
      <div className="fields">
        {num("targetKB", "Target size (KB)", 10, 65536)}
        <label>
          <input
            type="checkbox"
            checked={value.gray}
            onChange={(e) => onChange({ ...value, gray: e.target.checked })}
          />{" "}
          Grayscale output
        </label>
        <p className="hint">
          The export is image-only. Text selection and live forms are removed.
          The smallest attempt may exceed your target.
        </p>
      </div>
    );
  if (slug === "redact")
    return (
      <div className="fields">
        <label>
          Pages
          <input
            placeholder="All pages, or 1,3-5"
            value={value.pages}
            onChange={(e) => set("pages", e.target.value)}
          />
        </label>
        {["Left edge (%)", "Top edge (%)", "Width (%)", "Height (%)"].map(
          (name, i) => (
            <label key={name}>
              {name}
              <input
                type="number"
                value={value.region[i]}
                min={i < 2 ? 0 : 1}
                max={100}
                onChange={(e) => {
                  const region = [...value.region] as Values["region"];
                  region[i] = Number(e.target.value);
                  onChange({ ...value, region });
                }}
              />
            </label>
          ),
        )}
        <p className="hint">
          Coordinates are relative to the visible page from its top left.
          Inspect the downloaded result on every selected page.
        </p>
      </div>
    );
  if (slug === "fill")
    return (
      <label>
        Fields as JSON
        <textarea
          value={value.text}
          placeholder={'{"Name":"Ada","Approved":true}'}
          onChange={(e) => set("text", e.target.value)}
        />
      </label>
    );
  const ranged = [
    "highlight",
    "underline",
    "note",
    "draw",
    "draw-signature",
    "extract",
    "remove",
    "reorder",
    "duplicate",
    "rotate",
    "crop",
    "resize",
    "text",
    "numbers",
    "header",
    "watermark",
    "shape",
    "image",
    "image-watermark",
    "signature",
  ];
  const positioned = [
    "highlight",
    "underline",
    "note",
    "draw",
    "draw-signature",
    "text",
    "watermark",
    "shape",
    "image",
    "image-watermark",
    "signature",
  ];
  return (
    <div className="fields">
      {ranged.includes(slug) && (
        <label>
          Pages
          <input
            placeholder="All pages, or 1,3-5"
            value={value.pages}
            onChange={(e) => set("pages", e.target.value)}
          />
        </label>
      )}
      {slug === "rotate" &&
        select("angle", "Rotation (degrees)", [90, 180, 270])}
      {slug === "crop" && num("margin", "Inset on all sides (pt)", 0, 200)}
      {slug === "insert" && num("after", "Insert after page", 0, 300)}
      {slug === "resize" && select("size", "Page size", ["A4", "Letter"])}
      {["note", "text", "watermark", "header"].includes(slug) && (
        <label>
          {slug === "header" ? "Header text" : "Overlay text"}
          <input
            value={value.text}
            onChange={(e) => set("text", e.target.value)}
          />
        </label>
      )}
      {slug === "header" && (
        <label>
          Footer text
          <input value={value.footer} onChange={(e) => set("footer", e.target.value)} />
        </label>
      )}
      {["text", "watermark", "header", "numbers"].includes(slug) &&
        num("fontSize", "Font size (pt)", 6, 144)}
      {positioned.includes(slug) && (
        <>
          {num("x", "From left (pt)")}
          {num("y", "From bottom (pt)")}
        </>
      )}
      {[
        "draw",
        "draw-signature",
        "highlight",
        "underline",
        "image",
        "image-watermark",
        "signature",
        "shape",
      ].includes(slug) && num("width", "Width (pt)", 1)}
      {["draw", "draw-signature", "shape", "highlight"].includes(slug) &&
        num("height", "Height (pt)", 1)}
      {["draw", "draw-signature"].includes(slug) && (
        <InkPad
          value={value.strokes}
          change={(strokes) => onChange({ ...value, strokes })}
        />
      )}
    </div>
  );
}
