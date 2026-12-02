import { z } from "zod";
export const settings = z.object({
  pages: z.string().max(4000).default(""),
  angle: z.coerce
    .number()
    .int()
    .refine((n) => [0, 90, 180, 270].includes(n))
    .default(90),
  text: z.string().max(2000).default(""),
  footer: z.string().max(2000).default(""),
  x: z.coerce.number().min(0).max(14000).default(36),
  y: z.coerce.number().min(0).max(14000).default(48),
  width: z.coerce.number().positive().max(14000).default(140),
  height: z.coerce.number().positive().max(14000).default(48),
  size: z
    .enum(["A3", "A4", "A5", "A6", "Letter", "Legal", "Original", "Custom"])
    .default("A4"),
  orientation: z.enum(["Auto", "Portrait", "Landscape"]).default("Auto"),
  margin: z.coerce.number().min(0).max(200).default(24),
  original: z.boolean().default(false),
  quality: z.coerce.number().min(0.1).max(1).default(0.9),
  fit: z.enum(["Fit", "Fill"]).default("Fit"),
  perPage: z.coerce
    .number()
    .int()
    .refine((n) => [1, 2, 4].includes(n))
    .default(1),
  steps: z
    .array(z.enum(["reverse", "rotate", "numbers", "metadata"]))
    .min(1)
    .max(5)
    .default(["rotate"]),
  targetKB: z.coerce.number().int().min(10).max(65536).default(500),
  gray: z.boolean().default(false),
  region: z
    .tuple([
      z.number().min(0).max(100),
      z.number().min(0).max(100),
      z.number().min(1).max(100),
      z.number().min(1).max(100),
    ])
    .default([10, 10, 40, 10]),
  strokes: z
    .array(
      z
        .array(z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]))
        .max(1500),
    )
    .max(40)
    .default([]),
  after: z.coerce.number().int().min(0).default(1),
  fontSize: z.coerce.number().min(6).max(144).default(16),
});
export type Settings = z.output<typeof settings>;
export const sizes: Record<string, [number, number]> = {
  A3: [841.89, 1190.55],
  A4: [595.28, 841.89],
  A5: [419.53, 595.28],
  A6: [297.64, 419.53],
  Letter: [612, 792],
  Legal: [612, 1008],
};
export function pageList(value: string, count: number) {
  if (!value.trim()) return Array.from({ length: count }, (_, i) => i);
  const pages: number[] = [];
  for (const range of value.split(",")) {
    const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(range.trim());
    if (!match) throw Error("Use page numbers or ranges, such as 1,3-5.");
    const start = Number(match[1]),
      end = Number(match[2] || match[1]);
    if (
      start < 1 ||
      end > count ||
      end < start ||
      pages.length + end - start + 1 > 1000
    )
      throw Error("Page range is outside this document or too large.");
    for (let i = start; i <= end; i++) pages.push(i - 1);
  }
  return pages;
}
export type Input = { file: File; rotation: number; crop: number };
export type Output = {
  bytes: Uint8Array<ArrayBufferLike>;
  type: string;
  extension: string;
};
