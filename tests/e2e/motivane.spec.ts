import { expect, test } from "@playwright/test";

const ROUTES = [
  "/",
  "/dashboard",
  "/discover",
  "/cars",
  "/cars/tata-nexon-fearless-s-dca",
  "/compare",
  "/ownership",
  "/fuel",
  "/saved",
  "/history",
  "/assistant",
  "/checklist",
  "/settings",
];

test.describe("Motivane end-to-end checks", () => {
  test("every route renders without console errors or horizontal overflow", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    for (const route of ROUTES) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.locator("h1").first()).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(overflow, `Horizontal overflow detected on ${route}`).toBe(false);
    }

    expect(errors).toEqual([]);
  });

  test("ownership calculator produces exact ₹20,758 EMI and ₹5,000 fuel", async ({ page }) => {
    await page.goto("/ownership");
    await expect(page.getByTestId("emi-output")).toHaveText("₹20,758");
    await expect(page.getByTestId("fuel-output")).toHaveText("₹5,000");
  });

  test("landing prompt -> discover -> save -> reload preserves saved car", async ({ page }) => {
    await page.goto("/");
    await page.fill("#hero-prompt", "Family car under ₹15 lakh, automatic, strong safety");
    await page.getByRole("button", { name: "Find my car" }).click();
    await page.waitForURL("**/discover");
    await expect(page.getByText("Check your needs")).toBeVisible({ timeout: 15000 });
    await page.getByRole("button", { name: /Continue to questions|See shortlist/i }).click();
    const seeBtn = page.getByRole("button", { name: /See shortlist/i });
    if (await seeBtn.isVisible().catch(() => false)) {
      await seeBtn.click();
    }
    await expect(page.getByText("Best match for what you told us")).toBeVisible();
    await page.getByRole("button", { name: "Save" }).first().click();
    await page.goto("/saved");
    await page.reload();
    await expect(page.getByText("Cars (1)")).toBeVisible();
  });

  test("compare URL selection survives reload", async ({ page }) => {
    await page.goto("/compare?ids=tata-nexon-fearless-s-dca,maruti-brezza-zxi-at,mahindra-xuv-3xo-ax5-petrol-at");
    await page.reload();
    await expect(page.getByText("Tata Nexon Fearless S Petrol DCA")).toBeVisible();
    await expect(page.getByText("Maruti Suzuki Brezza ZXi AT")).toBeVisible();
    await expect(page.getByText("Mahindra XUV 3XO AX5 Petrol AT")).toBeVisible();
  });

  test("checklist progress survives reload", async ({ page }) => {
    await page.goto("/checklist");
    const firstCheckbox = page.locator('input[type="checkbox"]').first();
    await firstCheckbox.check();
    await page.reload();
    await expect(page.locator('input[type="checkbox"]').first()).toBeChecked();
  });
});
