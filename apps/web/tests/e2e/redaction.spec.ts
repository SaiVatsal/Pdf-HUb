import { test, expect } from "@playwright/test";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { readFile } from "node:fs/promises";
test("redaction fully rewrites source objects", async ({ page }) => {
  const src = await PDFDocument.create();
  const font = await src.embedFont(StandardFonts.Helvetica);
  src
    .addPage([200, 300])
    .drawText("PRIVATE-CONTENT", { font, x: 20, y: 255, size: 9 });
  src.setTitle("PRIVATE-METADATA");
  await page.goto("/tools/redact");
  await page
    .locator('input[type="file"]')
    .setInputFiles({
      name: "input.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(await src.save()),
    });
  await page.getByLabel("Left edge (%)", { exact: true }).fill("0");
  await page.getByLabel("Top edge (%)", { exact: true }).fill("0");
  await page.getByLabel("Width (%)", { exact: true }).fill("100");
  await page.getByLabel("Height (%)", { exact: true }).fill("30");
  await page.getByRole("button", { name: "Process files" }).click();
  const link = page.getByRole("link", { name: /Download/ });
  await expect(link).toBeVisible();
  const done = page.waitForEvent("download");
  await link.click();
  const bytes = await readFile((await (await done).path())!);
  const doc = await PDFDocument.load(bytes);
  expect(doc.getTitle()).toBeUndefined();
  expect(doc.getPageCount()).toBe(1);
  expect(doc.getPage(0).node.normalizedEntries().Font.keys()).toHaveLength(0);
  await page.goto("/tools/reader");
  await page
    .locator('input[type="file"]')
    .setInputFiles({
      name: "redacted.pdf",
      mimeType: "application/pdf",
      buffer: bytes,
    });
  await expect
    .poll(() =>
      page
        .locator("canvas")
        .evaluate((c: HTMLCanvasElement) =>
          [...c.getContext("2d")!.getImageData(30, 45, 1, 1).data].slice(0, 3),
        ),
    )
    .toEqual([0, 0, 0]);
});
