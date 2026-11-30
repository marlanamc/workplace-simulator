import { test, expect } from "@playwright/test";
import { waitForInteractive } from "./interactive";

// Tracks show to students only when every lesson in them is ready
// (src/lib/lessons/readiness.ts). Teachers see every track.
for (const lang of ["en", "es"]) {
  test(`${lang}: teacher view lists tracks before topics and keeps context through lessons`, async ({ page }, testInfo) => {
    await page.goto(`/lessons?teacher=1&lang=${lang}`);
    const pathways = page.getByTestId("lesson-pathways");
    await expect(pathways.getByRole("link")).toHaveCount(3);
    const section = await pathways.boundingBox();
    const topics = await page.locator("#topics-heading").boundingBox();
    expect(section!.y + section!.height).toBeLessThan(topics!.y);
    await page.screenshot({ path: testInfo.outputPath("pathways-home.png"), fullPage: true });
    await page.getByTestId("pathway-classwork").click();
    const cards = page.locator('[data-testid^="lesson-card-"]');
    await expect(cards).toHaveCount(4);
    expect(await cards.evaluateAll(nodes => nodes.map(n => n.getAttribute("data-testid")))).toEqual([
      "lesson-card-account-recovery", "lesson-card-mail-reply", "lesson-card-mail-attach", "lesson-card-coursework",
    ]);
    await expect(page.getByTestId("lesson-card-mail-attach").getByTestId("lesson-in-progress")).toBeVisible();
    await expect(page.getByTestId("lesson-card-account-recovery").getByTestId("lesson-in-progress")).toHaveCount(0);
    await page.getByRole("link", { name: lang === "en" ? "Español" : "English", exact: true }).click();
    await expect(page).toHaveURL(/pathway=classwork/);
    await page.getByTestId("lesson-card-account-recovery").getByRole("link").first().click();
    await waitForInteractive(page);
    await page.getByTestId("lesson-intro-start").click();
    await page.getByTestId("lesson-leave").click();
    await expect(page).toHaveURL(/pathway=classwork/);
    await expect(cards).toHaveCount(4);
  });

  test(`${lang}: students see only ready lessons and no unfinished tracks`, async ({ page }) => {
    await page.goto(`/lessons?lang=${lang}`);
    await expect(page.getByTestId("lesson-pathways")).toHaveCount(0);
    await expect(page.getByTestId("lessons-home")).toBeVisible();
    await page.goto(`/lessons?lang=${lang}&view=browse`);
    await expect(page.locator('[data-testid^="lesson-card-"]')).toHaveCount(5);
    await expect(page.getByTestId("lesson-card-mail-attach")).toHaveCount(0);
    await page.goto(`/lessons?lang=${lang}&skill=email`);
    await expect(page.getByTestId("lesson-card-mail-reply")).toBeVisible();
    await expect(page.getByTestId("lesson-card-mail-attach")).toHaveCount(0);
    await expect(page.getByTestId("lesson-in-progress")).toHaveCount(0);
    // A track link a teacher shared falls back to the library home.
    await page.goto(`/lessons?lang=${lang}&pathway=classwork`);
    await expect(page.getByTestId("pathway-lessons")).toHaveCount(0);
    await expect(page.getByTestId("lessons-home")).toBeVisible();
  });
}

for (const width of [390, 1366]) {
  test(`pathway fits ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/lessons?lang=es&teacher=1&pathway=job-application");
    await expect(page.locator('[data-testid^="lesson-card-"]')).toHaveCount(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath("pathway.png"), fullPage: true });
  });
}

test("pathways work without JavaScript and invalid keys return to discovery", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto("/lessons?teacher=1&pathway=unknown");
  await expect(page.getByTestId("lesson-pathways")).toBeVisible();
  await page.getByTestId("pathway-work-communication").click();
  await expect(page.locator('[data-testid^="lesson-card-"]')).toHaveCount(3);
  await context.close();
});
