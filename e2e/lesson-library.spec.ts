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
  await page.getByRole("link", { name: "Ver todos los temas", exact: true }).click();
  await expect(page.getByTestId("skill-filter-forms")).toBeVisible();
  await page.getByLabel("Buscar lecciones").fill("CODIGO");
  await page.getByLabel("Buscar lecciones").press("Enter");
  await expect(page.getByTestId("lesson-card-account-recovery")).toBeVisible();
  await expect(page.locator('[data-testid^="lesson-card-"]')).toHaveCount(1);
  await page.getByRole("link", { name: "Todos los temas" }).click();
  await expect(page).toHaveURL(/\/lessons\?lang=es$/);
});

test("until the new-job track is built, the home leads with the ready lessons in order", async ({ page }) => {
  await page.goto("/lessons");
  await expect(page.getByTestId("new-job-track")).toHaveCount(0);
  await expect(page.getByText("Coming soon")).toHaveCount(0);
  const list = page.getByTestId("start-with");
  await expect(list.getByRole("heading", { name: "Start with these lessons" })).toBeVisible();
  const cards = list.locator('[data-testid^="lesson-card-"]');
  expect(await cards.evaluateAll((nodes) => nodes.map((n) => n.getAttribute("data-testid")))).toEqual([
    "lesson-card-account-recovery", "lesson-card-phishing-check", "lesson-card-mail-reply", "lesson-card-call-out-sick", "lesson-card-w4-form",
  ]);
  await list.getByTestId("lesson-card-w4-form").getByRole("link").first().click();
  await expect(page).toHaveURL(/\/lessons\/w4-form\?/);
});

test("the old reference address keeps its view", async ({ page }) => {
  await page.goto("/lessons/reference?lang=es&skill=forms");
  await expect(page).toHaveURL(/\/lessons\?lang=es&skill=forms$/);
  await expect(page.getByTestId("lesson-card-w4-form")).toBeVisible();
});

for (const width of [390, 640, 1366]) {
  for (const path of ["/lessons?lang=es", "/lessons?lang=es&skill=spreadsheets", "/lessons?lang=es&q=correo"]) {
    test(`library fits width ${width}: ${path}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 768 });
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await expect(page.getByLabel("Buscar lecciones")).toBeVisible();
    });
  }
}

test("search and topic links work without JavaScript", async ({ browser, baseURL }) => {
  // A new context does not inherit the config's baseURL (E2E_PORT), so pass it.
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto("/lessons?lang=es");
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
  await expect(page.getByRole("heading", { name: "Practica una habilidad", exact: true })).toBeVisible();
});

for (const lang of ["en", "es"]) {
  test(`${lang}: student library is clean and teacher preview preserves context`, async ({ page }) => {
    await page.goto(`/lessons?lang=${lang}`);
    await expect(page.getByTestId("confidence-collection")).toHaveCount(0);
    await expect(page.getByTestId("teacher-view-bar")).toHaveCount(0);
    await page.getByTestId("skill-filter-email").click();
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
