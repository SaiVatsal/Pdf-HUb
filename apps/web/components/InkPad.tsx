import { useRef } from "react";
import type { Settings } from "@/lib/options";
export function InkPad({
  value,
  change,
}: {
  value: Settings["strokes"];
  change: (v: Settings["strokes"]) => void;
}) {
  const active = useRef(false);
  function point(e: React.PointerEvent<SVGSVGElement>): [number, number] {
    const b = e.currentTarget.getBoundingClientRect();
    return [
      Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)),
      Math.min(1, Math.max(0, (e.clientY - b.top) / b.height)),
    ];
  }
  return (
    <div>
      <p>Draw with a pointer or touch</p>
      <svg
        aria-label="Drawing area"
        viewBox="0 0 300 120"
        preserveAspectRatio="none"
        style={{
          width: "100%",
          height: 120,
          background: "white",
          border: "1px solid #8090a6",
          touchAction: "none",
        }}
        onPointerDown={(e) => {
          if (value.length >= 40) return;
          active.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          change([...value, [point(e)]]);
        }}
        onPointerMove={(e) => {
          if (
            active.current &&
            value.length &&
            value[value.length - 1].length < 1500
          )
            change([
              ...value.slice(0, -1),
              [...value[value.length - 1], point(e)],
            ]);
        }}
        onPointerUp={() => (active.current = false)}
        onPointerCancel={() => (active.current = false)}
      >
        {value.map((stroke, i) => (
          <polyline
            key={i}
            points={stroke
              .map(([x, y]) => [x * 300, y * 120].join(","))
              .join(" ")}
            fill="none"
            stroke="#17253b"
            strokeWidth="2"
          />
        ))}
      </svg>
      <button className="secondary" onClick={() => change([])}>
        Clear drawing
      </button>
    </div>
  );
}
