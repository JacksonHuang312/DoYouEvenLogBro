import { expect, test } from "./fixtures";
import { expectNoOverflow, expectTapTargets, shot } from "./helpers";
import { HERO } from "./seed";

const NOTE = "Seat on 4, slow negatives";

test.describe("Exercise notes (13.53)", () => {
  test("a note typed while logging is saved and shows on the saved workout and when editing", async ({ hero, page }, info) => {
    await hero.start({ unit: "kg", routine: true, lastBench: { weightKg: 60, reps: [9, 9, 9] } });
    await page.goto("/workout");
    await page.getByRole("button", { name: "Start Routine" }).click();
    const name = "Barbell Bench Press - Medium Grip";
    await expect(page.getByRole("heading", { name })).toBeVisible();

    const note = page.getByRole("textbox", { name: `Notes for ${name}` });
    await expect(note).toHaveAttribute("placeholder", "Add notes here...");
    await note.fill(NOTE);
    await shot(page, "workout-exercise-note");
    await expectNoOverflow(page, "Workout with a note", info);
    await expectTapTargets(page.locator("section").filter({ has: note }), "Exercise card with a note", info);

    await page.getByRole("textbox", { name: "Weight" }).first().fill("60");
    await page.getByRole("textbox", { name: "Reps" }).first().fill("8");
    await page.getByRole("button", { name: "Mark set done" }).first().click();
    await page.getByRole("button", { name: "Finish", exact: true }).click();
    // The routine has more sets than were checked off: confirm "Unchecked sets won't be saved."
    await page.getByRole("dialog").getByRole("button", { name: "Finish" }).click();
    await expect(page.getByRole("heading", { name: "Save Workout" })).toBeVisible();
    await page.getByRole("button", { name: "Save", exact: true }).click();

    // The saved workout's page shows it read-only under the exercise name.
    await expect(page).toHaveURL(new RegExp(`/w/${HERO.uid}/`));
    await expect(page.getByText(NOTE)).toBeVisible();
    await expect(page.getByRole("textbox", { name: `Notes for ${name}` })).toHaveCount(0);
    await shot(page, "saved-workout-exercise-note");
    await expectNoOverflow(page, "Saved workout with a note", info);

    // Editing the workout brings the note back into the field.
    const id = page.url().split("/").pop()!;
    await page.goto(`/workouts/${id}/edit`);
    await expect(page.getByRole("textbox", { name: `Notes for ${name}` })).toHaveValue(NOTE);
  });
});
