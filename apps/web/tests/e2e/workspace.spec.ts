import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { PDFDocument } from "pdf-lib";
import { readFile } from "node:fs/promises";
test("accessible responsive navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "PDF tools" })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.getByRole("searchbox", { name: "Search tools" }).fill("rotate");
  await expect(page.getByRole("link", { name: /Rotate pages/ })).toBeVisible();
});
test("offline image conversion and download", async ({ page }) => {
  await page.goto("/tools/image-to-pdf");
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 90;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(0, 0, 160, 90);
    return c.toDataURL().split(",")[1];
  });
  await page.locator('input[type="file"]').setInputFiles({
    name: "photo.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await page.getByRole("button", { name: "Create PDF" }).click();
  const link = page.getByRole("link", { name: /Download/ });
  await expect(link).toBeVisible();
  const pending = page.waitForEvent("download");
  await link.click();
  const download = await pending;
  const doc = await PDFDocument.load(await readFile((await download.path())!));
  expect(doc.getPageCount()).toBe(1);
  expect(doc.getPage(0).getWidth()).toBeCloseTo(841.89, 1);
});
test("reader renders PDF and corrupted input reports an error", async ({
  page,
}) => {
  const pdf = await PDFDocument.create();
  pdf.addPage([200, 300]);
  await page.goto("/tools/reader");
  await page.locator('input[type="file"]').setInputFiles({
    name: "sample.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(await pdf.save()),
  });
  await expect(page.getByText("1 / 1", { exact: true })).toBeVisible();
  await page.goto("/tools/rotate");
  await page.locator('input[type="file"]').setInputFiles({
    name: "bad.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("invalid"),
  });
  await page.getByRole("button", { name: "Process files" }).click();
  await expect(page.locator(".error")).toBeVisible();
});
