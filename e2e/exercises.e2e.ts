import { expect, test } from "./fixtures";
import { expectNoOverflow, expectTapTargets, shot } from "./helpers";
import { BENCH_ID } from "./seed";

/*
 * The exercise library and an exercise's page in the RPG layout (GAME_DESIGN.md 13.40) at 390px:
 * the muscle and equipment filters are the app's own list sheets, not the phone's native picker.
 */

test.describe("Exercises", () => {
  test("filters from the app's own lists, and an exercise's page shows its history", async ({ hero, page }, info) => {
    await hero.start({ lastBench: { weightKg: 100, reps: [5, 5, 3] } });
    await page.goto("/exercises");
    await expect(page.getByRole("heading", { name: "Exercises" })).toBeVisible();
    // No native selects are left.
    await expect(page.locator("select")).toHaveCount(0);

    // Muscle: the button opens a sheet; picking a muscle closes it and filters the list.
    await page.getByRole("button", { name: "Muscle: All muscles" }).click();
    const sheet = page.getByRole("dialog", { name: "Muscle" });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole("radio", { name: "All muscles" })).toHaveAttribute("aria-checked", "true");
    await shot(page, "exercises-muscle-sheet");
    await sheet.getByRole("radio", { name: /^biceps$/i }).click();
    await expect(sheet).toBeHidden();
    await expect(page.getByRole("button", { name: /^Muscle: biceps$/i })).toBeVisible();
    // By text content, not innerText: rows off screen skip rendering (content-visibility) and read as empty.
    const rows = page.getByRole("listitem");
    await expect(rows.first()).toContainText(/biceps/i);
    await expect(rows.filter({ hasNotText: /biceps/i })).toHaveCount(0);

    // Equipment narrows it further; "All equipment" undoes it.
    await page.getByRole("button", { name: "Equipment: All equipment" }).click();
    await page.getByRole("dialog", { name: "Equipment" }).getByRole("radio", { name: /^dumbbell$/i }).click();
    await expect(rows.first()).toContainText(/dumbbell/i);
    await expect(rows.filter({ hasNotText: /biceps · dumbbell/i })).toHaveCount(0);
    await shot(page, "exercises-filtered");
    await expectNoOverflow(page, "Exercises", info);
    await expectTapTargets(page.locator("main"), "Exercises", info);
    await page.getByRole("button", { name: /^Equipment: dumbbell$/i }).click();
    await page.getByRole("dialog", { name: "Equipment" }).getByRole("radio", { name: "All equipment" }).click();
    await expect(page.getByRole("button", { name: "Equipment: All equipment" })).toBeVisible();

    // The bench press page: the heaviest set and the seeded workout in its history.
    await page.goto(`/exercises/${encodeURIComponent(BENCH_ID)}`);
    await expect(page.getByText("Heaviest set")).toBeVisible();
    await expect(page.getByRole("heading", { name: "History" })).toBeVisible();
    await expect(page.getByText(/Push day ·/)).toBeVisible();
    await shot(page, "exercise-page");
    await expectNoOverflow(page, "Exercise page", info);
  });

  test("a custom exercise picks its muscle and equipment from the app's own lists (13.50)", async ({ hero, page }, info) => {
    await hero.start();
    await page.goto("/exercises");
    await page.getByRole("button", { name: "+ Custom" }).click();
    const form = page.locator("form").filter({ has: page.getByRole("heading", { name: "New exercise" }) });
    await expect(form.locator("select")).toHaveCount(0);
    await form.getByRole("textbox", { name: "Exercise name" }).fill("Landmine Press");

    // Muscles come grouped by the stat they train; picking one closes the sheet.
    await form.getByRole("button", { name: /^Muscle: / }).click();
    const muscles = page.getByRole("dialog", { name: "Muscle" });
    await expect(muscles.getByRole("list", { name: "shoulders" })).toBeVisible();
    await muscles.getByRole("radio", { name: /^traps$/i }).click();
    await expect(muscles).toBeHidden();
    await form.getByRole("button", { name: /^Equipment: / }).click();
    await page.getByRole("dialog", { name: "Equipment" }).getByRole("radio", { name: /^barbell$/i }).click();
    await expect(form.getByRole("button", { name: /^Equipment: barbell$/i })).toBeVisible();
    // The form fits the phone: nothing sticks out past it, and its controls are 44px.
    const formBox = (await form.boundingBox())!;
    for (const b of await form.getByRole("button").all()) {
      const box = (await b.boundingBox())!;
      expect(box.x + box.width).toBeLessThanOrEqual(formBox.x + formBox.width + 0.5);
    }
    await expectTapTargets(form, "Custom exercise form", info);
    await shot(page, "custom-exercise-form");

    await form.getByRole("button", { name: "Create exercise" }).click();
    await page.getByRole("searchbox", { name: "Search exercises" }).fill("landmine");
    await expect(page.getByRole("listitem").filter({ hasText: "Landmine Press" })).toContainText(/traps · barbell · custom/i);
  });
});
