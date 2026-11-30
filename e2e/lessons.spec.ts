import { test, expect, type Page } from "@playwright/test";

/**
 * Lesson mode: one game task on its own, with no account. The real desktop,
 * browser, and Job Card, and nothing the story adds around them.
 */

function jobCard(page: Page) {
  return page.locator("[data-job-card]");
}

/** Past the lesson's scene screen, onto the desktop. */
async function startLesson(page: Page) {
  await page.getByTestId("lesson-intro-start").click();
  await expect(page.getByTestId("lesson-intro")).toHaveCount(0);
}

async function finishAccountRecovery(page: Page) {
  await page.getByTestId("practice-email").fill("you@harborsidecafe.com");
  await page.getByPlaceholder("Enter your password").fill("Harbor2026");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  // Two texts mention Google; the real one is the one Google sent.
  await page.getByTestId("phone-texts").getByRole("button", { name: /^Google/ }).click();
  await page.getByPlaceholder("000000").fill("482915");
  await page.getByRole("button", { name: "Verify" }).click();
}

test("a guest runs the sign-in lesson in guided mode and can practice again", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/lessons/account-recovery");

  // The scene first: who you are and what is needed, never the game's welcome.
  await expect(page.getByTestId("simulator-welcome")).toHaveCount(0);
  await expect(page.getByTestId("lesson-intro")).toContainText("Your work account signed you out.");
  await startLesson(page);

  // Then the task, with only the lesson's tab and the facts to copy on screen.
  await expect(page.getByTestId("lesson-info-card")).toContainText("Harbor2026");
  await expect(page.getByTestId("bookmark-account-recovery")).toBeVisible();
  await expect(page.getByTestId("bookmarks-row").getByRole("button")).toHaveCount(1);
  await expect(page.getByTestId("shelf-my-job")).toHaveCount(0);

  const card = jobCard(page);
  await expect(card).toContainText("Sign in with a text code");
  // Guided spells out the step.
  await expect(card).toContainText("Enter the email and password from your key information.");

  // A password that is not the one on the card is corrected, by name.
  await page.getByTestId("practice-email").fill("you@harborsidecafe.com");
  await page.getByPlaceholder("Enter your password").fill("harbor2026");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(card).toContainText("That is not the password.");

  await finishAccountRecovery(page);
  await expect(card).toContainText("Sign in with a text code");
  // The quick check comes first; the card waits for it instead of saying "complete".
  await expect(page.getByTestId("comprehension-check")).toBeVisible();
  await expect(card).toContainText("One more step: answer the questions on the screen.");
  await expect(card).not.toContainText("Lesson complete");
  await expect(card.getByTestId("lesson-back")).toHaveCount(0);
  await expect(card.getByTestId("lesson-leave")).toBeVisible();
  await page.getByTestId("check-skip").click();
  await expect(page.getByTestId("comprehension-check")).toHaveCount(0);
  await expect(card).toContainText("Lesson complete");
  // The finish says what the learner can now do.
  await expect(card).toContainText("Keep your code private");
  const again = card.getByTestId("lesson-practice-again");
  await expect(again).toBeVisible();
  await expect(card.getByTestId("lesson-back")).toBeVisible();

  // Practice again remounts the task on its first step.
  await again.click();
  await expect(page.getByPlaceholder("Enter your password")).toBeVisible();
  await expect(card).toContainText("Enter the email and password from your key information.");
  expect(errors).toEqual([]);
});

test("the sign-in lesson makes the code a real safety choice", async ({ page }) => {
  await page.goto("/lessons/account-recovery");
  await startLesson(page);
  const card = jobCard(page);
  // Start with the email, then move to the password using Enter.
  await expect(page.getByTestId("practice-email")).toBeFocused();
  await page.keyboard.type("you@harborsidecafe.com");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Harbor2026");
  await page.keyboard.press("Enter");

  // Wait for the new step to own the card before submitting from its focused input.
  await expect(card).toContainText("Check the sender of each text.");
  // An empty code box is reported as empty, not as the wrong code.
  const code = page.getByPlaceholder("000000");
  await expect(code).toBeFocused();
  await code.press("Enter");
  await expect(card).toContainText("The box is empty.");

  // Opening a message does not reveal the answer; submitting its code is checked.
  await page.getByTestId("phone-texts").getByRole("button", { name: /Google Alert/ }).click();
  await expect(card).not.toContainText("That text is fake.");
  await code.focus();
  await expect(card).not.toContainText("That text is fake.");

  // Typing the fake text's number is its own correction.
  await code.fill("915482");
  await code.press("Enter");
  await expect(card).toContainText("That code is from the fake text.");
  await code.fill("482915");
  await expect(card).not.toContainText("That code is from the fake text.");
});

test("the phone with the code stays on screen at 150% text", async ({ page }) => {
  await page.setViewportSize({ width: 911, height: 512 });
  await page.goto("/lessons/account-recovery");
  await startLesson(page);
  await page.getByTestId("practice-email").fill("you@harborsidecafe.com");
  await page.getByPlaceholder("Enter your password").fill("Harbor2026");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByTestId("phone-texts").getByRole("button", { name: /^Google/ })).toBeInViewport();
});

test("independent mode states the goal instead of each click", async ({ page }) => {
  await page.goto("/lessons/account-recovery?mode=independent");
  await startLesson(page);
  const card = jobCard(page);
  await expect(card).toContainText("Sign in with a text code");
  await expect(card).toContainText("Sign in to the practice account using the key information.");
  await expect(card).not.toContainText("Enter the email and password from your key information.");
  await expect(card.getByRole("button", { name: "Show me", exact: true })).toHaveCount(0);
});

test("a Spanish link opens the lesson in Spanish", async ({ page }) => {
  await page.goto("/lessons/account-recovery?lang=es");
  await expect(page.getByTestId("lesson-intro")).toContainText("Tu cuenta del trabajo cerró tu sesión.");
  await page.getByTestId("lesson-intro-start").click();
  await expect(jobCard(page)).toContainText("Iniciar sesión con un código de texto");
});

test("an unknown or non-lesson task is a 404", async ({ page }) => {
  expect((await page.goto("/lessons/not-a-task"))?.status()).toBe(404);
  expect((await page.goto("/lessons/tour"))?.status()).toBe(404);
});

test("the library filters by skill and opens a lesson and its teacher preview", async ({ page }) => {
  await page.goto("/lessons?teacher=1");
  await page.getByTestId("skill-filter-accounts").click();
  await expect(page).toHaveURL(/skill=accounts/);
  await expect(page.getByRole("heading", { level: 1, name: "Accounts and passwords" })).toBeVisible();
  const card = page.getByTestId("lesson-card-account-recovery");
  await expect(card).toBeVisible();

  await card.getByRole("link", { name: /Teacher preview and guide/ }).click();
  await startLesson(page);
  await expect(page.getByTestId("teacher-preview")).toBeVisible();
  // The guide is teacher-facing: behind a button, above the computer, never on the Job Card.
  await expect(page.getByTestId("teacher-guide")).toHaveCount(0);
  await page.getByRole("button", { name: "Teacher guide" }).click();
  await expect(page.getByTestId("teacher-guide")).toContainText("Where students get stuck");
  await expect(jobCard(page)).not.toContainText("Where students get stuck");
});

test("the copied student link keeps support and language", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/lessons/account-recovery?preview=1&lang=es&returnTo=%2Flessons%3Fskill%3Daccounts");
  await page.getByTestId("lesson-intro-start").click();
  await jobCard(page).getByTestId("lesson-mode-independent").click();
  await expect(page).toHaveURL(/mode=independent/);
  await page.getByRole("button", { name: "Copiar enlace para estudiantes" }).click();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toContain("/lessons/account-recovery?");
  expect(link).toContain("mode=independent");
  expect(link).toContain("lang=es");
  expect(link).not.toContain("preview");
  expect(link).not.toContain("returnTo");
});

test("changing support mid-task keeps the student's place", async ({ page }) => {
  await page.goto("/lessons/account-recovery");
  await startLesson(page);
  await page.getByTestId("practice-email").fill("you@harborsidecafe.com");
  await page.getByPlaceholder("Enter your password").fill("Harbor2026");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByTestId("phone-texts")).toBeVisible();
  await jobCard(page).getByTestId("lesson-mode-independent").click();
  await expect(page.getByTestId("phone-texts")).toBeVisible();
  await expect(jobCard(page)).not.toContainText("Check the sender of each text.");
  await jobCard(page).getByTestId("lesson-mode-guided").click();
  await expect(jobCard(page)).toContainText("Check the sender of each text.");
});

test("the library and a lesson fit a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  for (const url of ["/lessons", "/lessons/account-recovery", "/lessons/account-recovery?preview=1"]) {
    await page.goto(url);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBeLessThanOrEqual(375);
    if (url !== "/lessons") {
      await page.getByTestId("lesson-intro-start").click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBeLessThanOrEqual(375);
    }
  }
  await jobCard(page).getByTestId("job-card-collapse").click();
  await expect(jobCard(page).getByTestId("job-card-collapse")).toHaveAttribute("aria-expanded", "false");
});

test.describe("saving", () => {
  const CLASS_CODE = `LESSON-${Date.now().toString().slice(-6)}`;
  const STUDENT = `Lesson Rosa ${Date.now()}`;
  const TEACHER = `Lesson Teacher ${Date.now()}`;

  async function addUser(page: Page, name: string) {
    await page.getByRole("button", { name: /Add user|Agregar usuario/ }).click();
    await page.getByPlaceholder("Jordan").fill(name);
    await page.getByPlaceholder("HARBOR-24").fill(CLASS_CODE);
    await page.locator('input[placeholder="••••"]').first().click();
    await page.keyboard.type("1234");
    await page.getByRole("button", { name: /^(Add|Agregar)$/ }).click();
  }

  test("a guest finishes, signs in, and the teacher sees the attempt", async ({ page, browser }) => {
    test.slow();
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon(process.env.DATABASE_URL!);

    // Teacher preview saves nothing, even after finishing.
    await page.goto("/lessons/account-recovery?preview=1");
    await startLesson(page);
    await finishAccountRecovery(page);
    await expect(jobCard(page).getByTestId("lesson-practice-again")).toBeVisible();
    await expect(jobCard(page).getByTestId("lesson-sign-in")).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem("lesson-attempt:account-recovery:guest"))).toBeNull();

    // A guest's finish stays in this browser until they sign in.
    await page.goto("/lessons/account-recovery?mode=independent&returnTo=%2Flessons%3Fskill%3Daccounts%26q%3Dcode");
    await startLesson(page);
    await finishAccountRecovery(page);
    await expect(jobCard(page)).toContainText("This computer remembers it");
    await jobCard(page).getByTestId("lesson-sign-in").click();
    await expect(page).toHaveURL(/\/login\?next=/);
    await addUser(page, STUDENT);
    await expect(page).toHaveURL(/\/lessons\/account-recovery\?.*transfer=1/, { timeout: 20_000 });
    expect(new URL(page.url()).searchParams.get("returnTo")).toBe("/lessons?skill=accounts&q=code");
    await expect(page.getByTestId("simulator-welcome")).toHaveCount(0);

    const [learner] = await sql`select id from learners where display_name = ${STUDENT} and class_code = ${CLASS_CODE}`;
    let row: Record<string, unknown> | undefined;
    await expect
      .poll(async () => {
        [row] = await sql`select state from practice_attempts where learner_id = ${learner.id} and activity_id = 'account-recovery'`;
        return row ? (row.state as { attempts: number }).attempts : 0;
      })
      .toBe(1);
    expect((row!.state as { mode: string }).mode).toBe("independent");
    // A lesson is not game credit.
    const completions = await sql`select 1 from task_completions where learner_id = ${learner.id}`;
    expect(completions).toHaveLength(0);
    expect(await page.evaluate(() => localStorage.getItem("lesson-attempt:account-recovery:guest"))).toBeNull();

    // A signed-in finish saves straight to the account.
    await finishAccountRecovery(page);
    await expect(jobCard(page)).toContainText("Saved. Your teacher can see it.");

    // The teacher sees it (role set in the DB, as teacher-review.spec.ts does).
    const teacherContext = await browser.newContext();
    const tp = await teacherContext.newPage();
    await tp.goto("/login?next=/teacher");
    await addUser(tp, TEACHER);
    await expect(tp).not.toHaveURL(/\/login/, { timeout: 20_000 });
    await sql`update learners set role = 'teacher' where display_name = ${TEACHER} and class_code = ${CLASS_CODE}`;
    await tp.goto("/teacher");
    const section = tp.getByTestId("teacher-lessons");
    await expect(section).toContainText(STUDENT);
    await expect(section).toContainText("Sign in with a text code");
    await expect(section.getByRole("row").filter({ hasText: STUDENT })).toContainText("2");
    await teacherContext.close();
  });
});

test("old practice links go to lessons", async ({ page }) => {
  await page.goto("/practice/password?lang=es");
  await expect(page).toHaveURL(/\/lessons\/account-recovery\?lang=es/);
  await page.goto("/practice");
  await expect(page).toHaveURL(/\/lessons$/);
});
