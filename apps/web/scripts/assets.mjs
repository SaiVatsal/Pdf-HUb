import { mkdirSync, copyFileSync, cpSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const root = dirname(require.resolve("pdfjs-dist/package.json"));
mkdirSync("public/vendor", { recursive: true });
copyFileSync(
  join(root, "build/pdf.worker.min.mjs"),
  "public/vendor/pdf.worker.min.mjs",
);
for (const dir of ["cmaps", "iccs", "wasm", "standard_fonts"]) {
  cpSync(join(root, dir), join("public/vendor", dir), { recursive: true });
}
