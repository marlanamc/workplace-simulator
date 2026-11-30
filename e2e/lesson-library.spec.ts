import { test, expect } from "@playwright/test";
import { waitForInteractive } from "./interactive";
import type { Page } from "@playwright/test";

/** The W-4 lesson's own form: a name, the sample address, and today's date. */
async function fillOwnW4(page: Page) {
  const today = new Date();
  await page.getByRole("textbox", { name: /^(Employee name|Nombre del empleado)/ }).fill("Ana Pérez");
  await page.getByTestId("w4-use-sample-address").click();
  await page.getByRole("radio", { name: /^(Single,|Soltero\/a,)/ }).check();
  await page.getByRole("textbox", { name: /^(Total dependent and other credits|Total de créditos por dependientes)/ }).fill("0.00");
  await page.getByRole("textbox", { name: /^(Signature|Firma)/ }).fill("Ana Pérez");
  await page.getByRole("textbox", { name: /^(Date|Fecha)/ }).fill(`${today.getMonth() + 1}/${today.getDate()}/${today.getFullYear()}`);
}

for (const lang of ["en", "es"] as const) {
  test(`${lang}: search, preview and completion preserve library context`, async ({ page }) => {
    await page.goto(`/lessons?teacher=1${lang === "es" ? "&lang=es" : ""}`);
    await waitForInteractive(page);
    // Home is the ready lessons, then topics; no other lesson rows.
    await expect(page.getByRole("heading", { name: lang === "es" ? "Practica una habilidad" : "Practice one skill", exact: true })).toBeVisible();
    await expect(page.locator('[data-testid^="lesson-card-"]')).toHaveCount(5);
    await expect(page.getByTestId("start-with").locator('[data-testid^="lesson-card-"]')).toHaveCount(5);
    await page.getByTestId("skill-filter-forms").click();
    await expect(page.getByRole("heading", { level: 1, name: lang === "es" ? "Formularios" : "Forms" })).toBeVisible();
    // Search inside the topic keeps the topic.
    await page.getByLabel(lang === "es" ? "Buscar lecciones" : "Search lessons").fill("W-4");
    await page.getByRole("button", { name: lang === "es" ? "Buscar" : "Search", exact: true }).click();
    await expect(page.locator('[data-testid^="lesson-card-"]')).toHaveCount(1);
    expect(new URL(page.url()).searchParams.get("skill")).toBe("forms");
    const card = page.getByTestId("lesson-card-w4-form");
    await card.getByRole("link", { name: /Teacher preview|Vista del docente/ }).click();
    await waitForInteractive(page);
    await page.getByTestId("lesson-intro-start").click();
    await expect(page.getByTestId("teacher-preview")).toBeVisible();
    expect(new URL(page.url()).searchParams.get("returnTo")).toContain("q=W-4");
    await page.goBack();
    await expect(card).toBeVisible();
    await card.getByRole("link", { name: /^(Start|Empezar)/ }).click();
    await waitForInteractive(page);
    await page.getByTestId("lesson-intro-start").click();
    await page.getByRole("button", { name: /Hide the rest|Ocultar el resto/ }).click();
    await fillOwnW4(page);
    await page.getByRole("button", { name: /^(Submit W-4|Enviar W-4)$/ }).click();
    await page.getByTestId("lesson-practice-again").click();
    await expect(page.getByRole("textbox", { name: /^(Signature|Firma)/ })).toHaveValue("");
    expect(new URL(page.url()).searchParams.get("returnTo")).toContain("skill=forms");
    // Complete again, then switch language to verify the return uses live language.
    await page.getByRole("button", { name: /Hide the rest|Ocultar el resto/ }).click();
    await fillOwnW4(page);
    await page.getByRole("button", { name: /^(Submit W-4|Enviar W-4)$/ }).click();
    await page.getByRole("button", { name: lang === "en" ? "ES" : "EN", exact: true }).click();
    // The quick check is up, so the way out is the card's "← Lessons" link.
    await page.getByTestId("lesson-leave").click();
    await expect(page).toHaveURL(/\/lessons\?/);
    const returned = new URL(page.url());
    expect(returned.pathname).toBe("/lessons");
    expect(returned.searchParams.get("skill")).toBe("forms");
    expect(returned.searchParams.get("q")).toBe("W-4");
    expect(returned.searchParams.get("teacher")).toBe("1");
    expect(returned.searchParams.get("lang")).toBe(lang === "en" ? "es" : null);
    // The finished lesson now shows as done.
    await expect(page.getByTestId("lesson-card-w4-form")).toContainText(lang === "en" ? "Hecha" : "Done");
    await expect(page.getByTestId("lesson-card-w4-form").getByRole("link", { name: /^(Otra vez|Do again)/ })).toBeVisible();
  });
}

test("students see no teacher links unless a teacher asks for them", async ({ page }) => {
  await page.goto("/lessons?skill=forms");
  await expect(page.getByTestId("lesson-card-w4-form")).toBeVisible();
  await expect(page.getByRole("link", { name: /Teacher preview/ })).toHaveCount(0);
  await page.getByRole("link", { name: "For teachers", exact: true }).click();
  await expect(page.getByTestId("lesson-card-w4-form").getByRole("link", { name: /Teacher preview/ })).toBeVisible();
});

test("no results, language switching, clearing and keyboard search", async ({ page }) => {
  await page.goto("/lessons?skill=forms&q=zzzz");
  await expect(page.getByText("No lessons match.", { exact: false })).toBeVisible();
  await page.getByRole("link", { name: "Español", exact: true }).click();
  expect(new URL(page.url()).searchParams.get("q")).toBe("zzzz");
  // Students' home has no topics, so an empty search offers every lesson.
  await page.getByRole("main").getByRole("link", { name: "Todas las lecciones", exact: true }).click();
  await expect(page).toHaveURL(/\/lessons\?lang=es&view=browse$/);
  await expect(page.getByTestId("lessons-browse")).toBeVisible();
  await page.goto("/lessons?lang=es&q=zzzz");
  await page.getByLabel("Buscar lecciones").fill("CODIGO");
  await page.getByLabel("Buscar lecciones").press("Enter");
  await expect(page.getByTestId("lesson-card-account-recovery")).toBeVisible();
  await expect(page.locator('[data-testid^="lesson-card-"]')).toHaveCount(1);
  await page.getByRole("link", { name: "Inicio" }).click();
  await expect(page).toHaveURL(/\/lessons\?lang=es$/);
});

const READY_ORDER = ["account-recovery", "phishing-check", "mail-reply", "call-out-sick", "w4-form"];

/** A guest who finished `keys` on this computer, with the account lookup mocked out. */
async function guestWhoFinished(page: Page, keys: string[]) {
  await page.route("**/api/lessons", (route) => route.fulfill({ json: { signedIn: false } }));
  await page.addInitScript((done) => {
    for (const key of done)
      localStorage.setItem(`lesson-attempt:${key}:guest`, JSON.stringify({ version: 1, mode: "guided", attempts: 1, modes: ["guided"], completedAt: "2026-11-30T10:00:00Z" }));
  }, keys);
}

test("until the new-job track is built, a new student's home offers the first ready lesson", async ({ page }) => {
  await guestWhoFinished(page, []);
  await page.goto("/lessons");
  await expect(page.getByTestId("new-job-track")).toHaveCount(0);
  await expect(page.getByText("Coming soon")).toHaveCount(0);
  // One way in: no search, no topics, one big Start.
  await expect(page.getByLabel("Search lessons")).toHaveCount(0);
  await expect(page.locator('[data-testid^="skill-filter-"]')).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1, name: "Here is your first lesson." })).toBeVisible();
  const next = page.getByTestId("next-lesson");
  await expect(next).toHaveAttribute("data-lesson", "account-recovery");
  await expect(next).toContainText("Lesson 1 of 5");
  await page.getByTestId("next-lesson-start").click();
  await expect(page).toHaveURL(/\/lessons\/account-recovery\?/);
});

test("the next lesson is the first one not done, and the others are a tap away", async ({ page }) => {
  await guestWhoFinished(page, ["account-recovery", "mail-reply"]);
  await page.goto("/lessons?lang=es");
  await expect(page.getByRole("heading", { level: 1, name: "Hola de nuevo. Esta es tu próxima lección." })).toBeVisible();
  await expect(page.getByTestId("next-lesson")).toHaveAttribute("data-lesson", "phishing-check");
  await expect(page.getByTestId("next-lesson")).toContainText("Lección 2 de 5 · 2 de 5 hechas");
  // "Something else?" points at lessons not done before ones that are.
  const situations = page.locator('[data-testid^="situation-"]');
  expect(await situations.evaluateAll((nodes) => nodes.map((n) => n.getAttribute("data-testid")))).toEqual([
    "situation-call-out-sick", "situation-w4-form", "situation-account-recovery",
  ]);
  await page.getByTestId("situation-w4-form").click();
  await expect(page).toHaveURL(/\/lessons\/w4-form\?lang=es/);
});

test("browse lists every ready lesson by situation, marks done and up next, and lessons return to it", async ({ page }) => {
  await guestWhoFinished(page, ["account-recovery"]);
  await page.goto("/lessons");
  await page.getByTestId("header-all-lessons").click();
  await expect(page).toHaveURL(/\/lessons\?view=browse$/);
  await expect(page.getByRole("heading", { level: 1, name: "What is happening at work?" })).toBeVisible();
  const cards = page.locator('[data-testid^="lesson-card-"]');
  expect(await cards.evaluateAll((nodes) => nodes.map((n) => n.getAttribute("data-testid")))).toEqual(READY_ORDER.map((k) => `lesson-card-${k}`));
  await expect(page.getByTestId("lesson-card-account-recovery")).toContainText("Done");
  await expect(page.getByTestId("lesson-card-account-recovery")).toContainText("Do again");
  await expect(page.getByTestId("lesson-card-phishing-check")).toContainText("Up next");
  await expect(page.getByTestId("lesson-card-call-out-sick")).toContainText("I'm sick and can't go to work.");
  await page.getByTestId("lesson-card-call-out-sick").getByRole("link").click();
  await expect(page).toHaveURL(/\/lessons\/call-out-sick\?/);
  expect(new URL(page.url()).searchParams.get("returnTo")).toBe("/lessons?view=browse");
  await page.goBack();
  await page.getByRole("link", { name: "Home", exact: true }).click();
  await expect(page).toHaveURL(/\/lessons$/);
});

test("when every lesson is done, the home says so and points to all lessons", async ({ page }) => {
  await guestWhoFinished(page, READY_ORDER);
  await page.goto("/lessons");
  await expect(page.getByRole("heading", { level: 1, name: "You did all 5 lessons." })).toBeVisible();
  await expect(page.getByTestId("next-lesson")).toHaveCount(0);
  await page.getByTestId("all-lessons-done").getByRole("link").click();
  await expect(page).toHaveURL(/\/lessons\?view=browse$/);
});

test("the old reference address keeps its view", async ({ page }) => {
  await page.goto("/lessons/reference?lang=es&skill=forms");
  await expect(page).toHaveURL(/\/lessons\?lang=es&skill=forms$/);
  await expect(page.getByTestId("lesson-card-w4-form")).toBeVisible();
});

for (const width of [390, 640, 1366]) {
  for (const path of ["/lessons?lang=es", "/lessons?lang=es&view=browse", "/lessons?lang=es&skill=spreadsheets", "/lessons?lang=es&q=correo"]) {
    test(`library fits width ${width}: ${path}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 768 });
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      // Students' home and browse have no search; topics and results keep it.
      if (/skill=|q=/.test(path)) await expect(page.getByLabel("Buscar lecciones")).toBeVisible();
      else await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    });
  }
}

test("search and topic links work without JavaScript", async ({ browser, baseURL }) => {
  // A new context does not inherit the config's baseURL (E2E_PORT), so pass it.
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  // The students' home and browse are plain links too.
  await page.goto("/lessons?lang=es");
  await expect(page.getByTestId("next-lesson-start")).toHaveAttribute("href", /\/lessons\/account-recovery\?/);
  await page.getByTestId("see-all-lessons").click();
  await expect(page.locator('[data-testid^="lesson-card-"]')).toHaveCount(5);
  // Topics and search are on the teachers' home.
  await page.goto("/lessons?lang=es&teacher=1");
  await page.getByTestId("skill-filter-forms").click();
  await page.getByLabel("Buscar lecciones").fill("W-4");
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(page.locator('[data-testid^="lesson-card-"]')).toHaveCount(1);
  expect(new URL(page.url()).searchParams.get("skill")).toBe("forms");
  await context.close();
});

test("the sign-in screen links to lessons in the chosen language", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Español", exact: true }).click();
  await page.getByRole("link", { name: "Ir a las lecciones" }).click();
  await expect(page).toHaveURL(/\/lessons\?lang=es$/);
  await expect(page.getByTestId("lessons-home")).toBeVisible();
  await expect(page.getByTestId("next-lesson-start")).toHaveText(/Empezar la lección/);
});

for (const lang of ["en", "es"]) {
  test(`${lang}: student library is clean and teacher preview preserves context`, async ({ page }) => {
    await page.goto(`/lessons?lang=${lang}`);
    await expect(page.getByTestId("confidence-collection")).toHaveCount(0);
    await expect(page.getByTestId("teacher-view-bar")).toHaveCount(0);
    await page.goto(`/lessons?lang=${lang}&skill=email`);
    const studentRow = page.getByTestId("lesson-card-mail-reply");
    await expect(studentRow.getByRole("link")).toHaveCount(1);
    await page.getByRole("link", { name: lang === "es" ? "Para docentes" : "For teachers", exact: true }).click();
    await expect(page.getByTestId("teacher-view-bar")).toBeVisible();
    await expect(page.getByTestId("lesson-card-mail-reply").getByTestId("lesson-teaching-sequence")).toBeVisible();
    await page.getByTestId("preview-student-view").click();
    await expect(page).not.toHaveURL(/teacher=1/);
    await expect(page).toHaveURL(/skill=email/);
    if (lang === "es") await expect(page).toHaveURL(/lang=es/);
    await expect(page.getByTestId("lesson-card-mail-reply").getByRole("link")).toHaveCount(1);
    await expect(page.getByTestId("teacher-view-bar")).toHaveCount(0);
    await page.goto(`/lessons?teacher=1&lang=${lang}`);
    await expect(page.getByTestId("confidence-collection")).toBeVisible();
    await page.getByTestId("confidence-collection").click();
    await expect(page).toHaveURL(/confidence.*teacher=1/);
    await page.goto(`/lessons/confidence?lang=${lang}`);
    await expect(page).toHaveURL(lang === "es" ? /\/lessons\?lang=es$/ : /\/lessons$/);
  });
}
