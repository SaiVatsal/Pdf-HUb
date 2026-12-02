import test from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { unzipSync } from "fflate";
import { processPdf } from "../lib/pdf-engine";
import { pageList, settings } from "../lib/options";
async function source() {
  const doc = await PDFDocument.create();
  doc.addPage([110, 200]);
  doc.addPage([220, 300]);
  return doc.save();
}
for (const [slug, widths, pages] of [
  ["merge", [110, 220, 110, 220], ""],
  ["reverse", [220, 110], ""],
  ["extract", [220], "2"],
  ["remove", [110], "2"],
  ["duplicate", [110, 110, 220], "1"],
  ["alternate", [110, 110, 220, 220], ""],
  ["insert", [110, 110, 220, 220], ""],
  ["reorder", [220, 110], "2,1"],
] as const) {
  test(slug, async () => {
    const data = await source();
    const r = await processPdf(slug, [data, data], settings.parse({ pages }));
    const doc = await PDFDocument.load(r.bytes);
    assert.deepEqual(
      doc.getPages().map((p) => p.getWidth()),
      widths,
    );
  });
}
test("range validation", () => {
  assert.throws(() => pageList("0-2", 3));
  assert.throws(() => pageList("1-99999", 3));
  assert.deepEqual(pageList("2,1-2", 3), [1, 0, 1]);
});
test("rotate and split", async () => {
  const data = await source();
  const r = await processPdf(
    "rotate",
    [data],
    settings.parse({ pages: "1", angle: 90 }),
  );
  const doc = await PDFDocument.load(r.bytes);
  assert.deepEqual(
    doc.getPages().map((p) => p.getRotation().angle),
    [90, 0],
  );
  const zip = await processPdf("split", [data], settings.parse({}));
  for (const page of Object.values(unzipSync(zip.bytes)))
    assert.equal((await PDFDocument.load(page)).getPageCount(), 1);
});
for (const tool of [
  "text",
  "header",
  "watermark",
  "numbers",
  "shape",
  "metadata",
  "crop",
  "resize",
])
  test(tool, async () => {
    const r = await processPdf(
      tool,
      [await source()],
      settings.parse({ text: "Studio" }),
    );
    assert.equal((await PDFDocument.load(r.bytes)).getPageCount(), 2);
  });
test("reject empty output", async () => {
  await assert.rejects(
    processPdf("remove", [await source()], settings.parse({})),
    /Keep at least/,
  );
});

test("a footer can be applied without a header", async () => {
  const output = await processPdf("header", [await source()], settings.parse({ footer: "Internal" }));
  const pages = (await PDFDocument.load(output.bytes)).getPages();
  assert.ok(pages.every((page) => page.node.Contents()));
});
