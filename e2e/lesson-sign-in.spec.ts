import { test, expect, type Page } from "@playwright/test";
import { waitForInteractive } from "./interactive";

// No remembered Lessons / Workplace Story choice, unlike the rest of the suite.
test.use({ storageState: { cookies: [], origins: [] } });

async function addUser(page: Page, name: string) {
  await waitForInteractive(page);
  await page.getByRole("button", { name: /Add user|Agregar usuario/ }).click();
  await page.getByPlaceholder("Jordan").fill(name);
  await page.getByPlaceholder("HARBOR-24").fill("TEST-E2E");
  await page.locator('input[placeholder="••••"]').first().fill("1234");
  await page.getByRole("button", { name: /^(Add|Agregar)$/ }).click();
}

test("sign-in from the main screen asks once, then remembers Lessons", async ({ page }) => {
  const name = `Chooser ${Date.now()}`;
  await page.goto("/login");
  await addUser(page, name);
  await expect(page).toHaveURL(/\/start$/);
  await expect(page.getByRole("heading", { name: `Hi, ${name}. What do you want to do today?` })).toBeVisible();
  await page.getByTestId("start-lessons").click();
  await expect(page).toHaveURL(/\/lessons$/);
  await expect(page.getByTestId("lessons-account")).toContainText(name);

  // Signing out stays on lessons, ready for the next student.
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/lessons$/);
  await expect(page.getByTestId("lessons-sign-in")).toBeVisible();

  // The next sign-in on this computer skips the question.
  await page.goto("/login");
  await waitForInteractive(page);
  const cookies = await page.context().cookies();
  expect(cookies.find((c) => c.name === "home")?.value).toBe("lessons");
});

test("Sign in on the lessons page comes back to the same view", async ({ page }) => {
  await page.goto("/lessons?pathway=job-application");
  await page.getByTestId("lessons-sign-in").click();
  await expect(page).toHaveURL(/\/login\?next=/);
  await addUser(page, `Return ${Date.now()}`);
  await expect(page).toHaveURL(/\/lessons\?pathway=job-application$/);
  await expect(page.getByTestId("lessons-account")).toBeVisible();
});

test("Workplace Story from the chooser goes to the simulator", async ({ page }) => {
  await page.goto("/login");
  await addUser(page, `Story ${Date.now()}`);
  await page.getByTestId("start-story").click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId("welcome-continue")).toBeVisible();
});
