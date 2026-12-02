import { test, expect } from "@playwright/test";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { readFile } from "node:fs/promises";

test("cold-launches offline and processes previously unopened tools without accounts or a network", async ({
  page,
  context,
}) => {
  test.setTimeout(120_000);
  await page.goto("/");
  const manifest = await (
    await page.request.get("/manifest.webmanifest")
  ).json();
  expect(manifest.display).toBe("standalone");
  expect(
    manifest.icons.some((icon: { sizes: string }) => icon.sizes === "512x512"),
  ).toBe(true);
  const readiness = page.locator(".offlinebadge");
  await expect(readiness).not.toHaveText("Preparing offline tools…", { timeout: 60_000 });
  await expect(readiness).toHaveText("Ready offline");
  const toolLinks = await page
    .locator(".launchtool")
    .evaluateAll((links) =>
      links.map((link) => (link as HTMLAnchorElement).pathname),
    );
  expect(toolLinks.length).toBe(43);
  const source = await PDFDocument.create();
  const font = await source.embedFont(StandardFonts.Helvetica);
  source
    .addPage([240, 320])
    .drawText("Offline document", { font, x: 18, y: 125 });
  const input = {
    name: "local.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(await source.save()),
  };
  const origin = new URL(page.url()).origin;
  await context.setOffline(true);
  await page.close();
  const app = await context.newPage();
  const remote: string[] = [];
  app.on("request", (request) => {
    if (
      request.method() === "POST" ||
      (/^https?:/.test(request.url()) &&
        new URL(request.url()).origin !== origin)
    )
      remote.push(request.url());
  });
  await app.goto("/");
  await expect(
    app.getByRole("heading", { name: "PDF tools", exact: true }),
  ).toBeVisible();
  await app.getByRole("link", { name: "Rotate pages", exact: true }).click();
  await app.locator('input[type="file"]').setInputFiles(input);
  await app.getByRole("button", { name: "Process files" }).click();
  const download = app.waitForEvent("download");
  await app.getByRole("link", { name: /Download/ }).click();
  const output = await PDFDocument.load(
    await readFile((await (await download).path())!),
  );
  expect(output.getPage(0).getRotation().angle).toBe(90);
  await app.goto("/tools/pdf-to-text/");
  await app.locator('input[type="file"]').setInputFiles(input);
  await app.getByRole("button", { name: "Process files" }).click();
  const textDownload = app.waitForEvent("download");
  await app.getByRole("link", { name: /Download/ }).click();
  expect(
    await readFile((await (await textDownload).path())!, "utf8"),
  ).toContain("Offline document");
  await app.goto("/tools/reader/");
  await app.locator('input[type="file"]').setInputFiles(input);
  await expect(app.getByText("1 / 1", { exact: true })).toBeVisible();
  const routes = await app.evaluate(
    async (paths) =>
      Promise.all(paths.map(async (path) => (await fetch(path)).ok)),
    toolLinks,
  );
  expect(routes.every(Boolean)).toBe(true);
  expect(remote).toEqual([]);
});
