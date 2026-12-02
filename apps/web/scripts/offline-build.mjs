import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { extname, join } from "node:path";

const directory = "out";
async function walk(relative = "") {
  const files = [];
  for (const item of await readdir(join(directory, relative), {
    withFileTypes: true,
  })) {
    const name = relative ? relative + "/" + item.name : item.name;
    if (item.isDirectory()) files.push(...(await walk(name)));
    else files.push(name);
  }
  return files;
}
const files = (await walk())
  .filter(
    (file) => !["sw.js", "serve.json"].includes(file) &&
      !file.split("/").some(part => part.startsWith(".")) &&
      !/^offline-[a-f0-9]+\.bin$/.test(file) && !file.endsWith(".map"),
  )
  .sort();
const template = await readFile("scripts/service-worker.template.js", "utf8");
const hash = createHash("sha256").update(template);
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript",
  ".css": "text/css", ".txt": "text/plain; charset=utf-8", ".wasm": "application/wasm",
  ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".ttf": "font/ttf",
  ".json": "application/json", ".webmanifest": "application/manifest+json",
};
const entries = [], buffers = [];
let offset = 0;
for (const file of files) {
  const data = await readFile(join(directory, file));
  const route = file.replace(/(^|\/)index\.html$/, "$1");
  const url = "/" + route.split("/").map(encodeURIComponent).join("/");
  entries.push([url, types[extname(file)] || "application/octet-stream", offset, data.length]);
  buffers.push(data);
  offset += data.length;
}
const bundle = Buffer.concat(buffers);
const checksum = createHash("sha256").update(bundle).digest("hex");
const index = JSON.stringify(entries);
const version = hash.update(index).update(checksum).digest("hex").slice(0, 20);
await writeFile(join(directory, "offline-" + checksum + ".bin"), bundle);
const worker = template
  .replace('"__BUILD__"', JSON.stringify(version))
  .replace('"__CHECKSUM__"', JSON.stringify(checksum))
  .replace('["__ASSETS__"]', index);
await writeFile(join(directory, "sw.js"), worker);
await writeFile(
  join(directory, "serve.json"),
  JSON.stringify({
    directoryListing: false,
    cleanUrls: true,
    trailingSlash: true,
    headers: [
      {
        source: "**",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
      {
        source: "sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache" }],
      },
    ],
  }),
);
console.log("Packaged " + entries.length + " offline resources in " + bundle.length + " bytes.");
