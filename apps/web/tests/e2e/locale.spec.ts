import { test, expect } from "@playwright/test";

test.use({ locale: "te-IN" });

test("navigation uses the device language", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("navigation", { name: "ప్రధాన మెనూ" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "సాధనాలు" })).toHaveAttribute(
    "href",
    "/",
  );
});
