import { test, expect } from "@playwright/test";
import { waitForInteractive } from "./interactive";

// The W-4 lesson is the learner's own form (readiness plan D3): their name,
// their or the sample address, always the sample Social Security number.
// Robin's form is the optional practice case at ?case=practice.
for (const lang of ["en", "es"] as const) {
  test(`${lang}: own W-4 never asks for a real SSN, explains status, prints, and offers the practice case`, async ({ page }) => {
    const es = lang === "es";
    await page.goto(`/lessons/w4-form${es ? "?lang=es" : ""}`);
    await waitForInteractive(page);
    await expect(page.getByTestId("lesson-intro")).toContainText("000-00-0000");
    await page.getByTestId("lesson-intro-start").click();

    const ssn = page.getByTestId("w4-ssn");
    await expect(ssn).toHaveValue("000-00-0000");
    await expect(ssn).toHaveAttribute("readonly", "");

    await page.getByRole("textbox", { name: es ? /^Nombre del empleado/ : /^Employee name/ }).fill("Ana Pérez");
    await page.getByTestId("w4-use-sample-address").click();
    await expect(page.getByRole("textbox", { name: es ? /^Dirección/ : /^Address/ })).toHaveValue("123 Practice Lane, Boston, MA 02118");

    // Any status is the learner's to choose: no correction, unlike Robin's form.
    await page.getByRole("radio", { name: es ? /^Cabeza de familia/ : /^Head of household/ }).check();
    await expect(page.locator("[data-job-card]")).not.toContainText(es ? "Robin no tiene hijos" : "Robin has no children");

    await page.getByRole("textbox", { name: es ? /^Total de créditos/ : /^Total dependent and other credits/ }).fill("$2,200");
    await page.getByRole("textbox", { name: es ? /^Firma/ : /^Signature/ }).fill("Robin Avery");
    const today = new Date();
    await page.getByRole("textbox", { name: es ? /^Fecha/ : /^Date/ }).fill(`${today.getMonth() + 1}/${today.getDate()}/${today.getFullYear()}`);
    await page.getByRole("button", { name: es ? "Enviar W-4" : "Submit W-4", exact: true }).click();
    // The signature must match the name typed at the top.
    await expect(page.locator("[data-job-card]")).toContainText(es ? "el mismo nombre que escribiste arriba" : "same name you typed at the top");
    await page.getByRole("textbox", { name: es ? /^Firma/ : /^Signature/ }).fill("Ana Pérez");
    await page.getByRole("button", { name: es ? "Enviar W-4" : "Submit W-4", exact: true }).click();

    // The quick check comes first; the finished form is behind it.
    await expect(page.getByTestId("comprehension-check")).toContainText(es ? "Seguro Social" : "Social Security");
    await page.getByTestId("check-skip").click();
    // A lesson is one form: never the I-9 and its work-status attestation.
    await expect(page.getByRole("heading", { name: /I-9/ })).toHaveCount(0);
    const summary = page.getByTestId("w4-own-summary");
    await expect(summary).toContainText("Ana Pérez");
    await expect(summary).toContainText("000-00-0000");
    await expect(page.getByTestId("w4-print")).toBeVisible();
    // The printout is on the page (print-only) with the practice stamp.
    await expect(page.locator("#w4-printout")).toContainText(es ? "PRÁCTICA" : "PRACTICE");

    await page.getByTestId("w4-practice-case").click();
    await expect(page).toHaveURL(/case=practice/);
    await expect(page.getByTestId("lesson-intro")).toContainText("Robin");
  });
}

test("the practice case is Robin's form, and only lessons with one accept ?case=practice", async ({ page }) => {
  await page.goto("/lessons/w4-form?case=practice");
  await waitForInteractive(page);
  await page.getByTestId("lesson-intro-start").click();
  await expect(page.getByTestId("w4-ssn")).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: /^Employee name/ })).toHaveValue("Robin Avery");
  expect((await page.goto("/lessons/mail-reply?case=practice"))?.status()).toBe(404);
});
