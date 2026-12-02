import { zipSync } from "fflate";
import { processPdf } from "./pdf-engine";
import type { Settings, Output } from "./options";
export const pipelineTools = [
  "reverse",
  "rotate",
  "numbers",
  "metadata",
] as const;
export async function runPipeline(
  files: Uint8Array[],
  steps: string[],
  opt: Settings,
  batch: boolean,
): Promise<Output> {
  if (
    !steps.length ||
    steps.length > 5 ||
    !steps.every((step) => pipelineTools.some((s) => s === step))
  )
    throw Error("Choose up to five supported operations.");
  if (!files.length || (!batch && files.length !== 1))
    throw Error("Select a single workflow source.");
  const results: Record<string, Uint8Array> = {};
  let total = 0;
  for (const [i, file] of files.entries()) {
    let bytes = file;
    for (const step of steps) {
      const result = await processPdf(step, [bytes], opt);
      bytes = new Uint8Array(result.bytes);
    }
    if (!batch) return { bytes, type: "application/pdf", extension: "pdf" };
    total += bytes.length;
    if (total > 48 * 1048576) throw Error("Batch output exceeds 48 MB.");
    results["document-" + (i + 1) + ".pdf"] = bytes;
  }
  return {
    bytes: zipSync(results, { level: 0 }),
    type: "application/zip",
    extension: "zip",
  };
}
