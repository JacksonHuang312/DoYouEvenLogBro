import { expect, test } from "./fixtures";
import { expectNoOverflow, expectTapTargets, shot } from "./helpers";
import { HERO, RIVAL, seedRival } from "./seed";

/*
 * Search, the follow lists, Follow requests and the training calendar in the RPG layout
 * (GAME_DESIGN.md 13.43 to 13.45) at 390px, with a rival the hero follows.
 */

test.describe("Social screens", () => {
  test("search, following, requests and the calendar keep working in the RPG layout", async ({ hero, page }, info) => {
    await hero.start({ lastBench: { weightKg: 100, reps: [5, 5, 5] } });
    await seedRival({ power: 100, level: 10 });

    // Search finds the rival, already followed.
    await page.goto("/search");
    await expect(page.getByRole("heading", { name: "Search" })).toBeVisible();
    await page.getByRole("searchbox", { name: "Search users" }).fill(RIVAL.username.slice(0, 3));
    const row = page.getByRole("listitem").filter({ hasText: RIVAL.username });
    await expect(row).toBeVisible();
    await expect(row.getByRole("button", { name: "Following" })).toBeVisible();
    await shot(page, "search");
    await expectNoOverflow(page, "Search", info);
    await expectTapTargets(page.locator("main"), "Search", info);

    // The hero's Following list, with the back link to the profile.
    await page.goto(`/u/${HERO.uid}/following`);
    await expect(page.getByRole("heading", { name: "Following" })).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: RIVAL.username })).toBeVisible();
    await expect(page.getByRole("link", { name: "Profile" })).toHaveAttribute("href", "/profile");
    await expectNoOverflow(page, "Following", info);
    await expectTapTargets(page.locator("main"), "Following", info);

    // No requests: the empty message.
    await page.goto("/profile/requests");
    await expect(page.getByRole("heading", { name: "Follow requests" })).toBeVisible();
    await expect(page.getByText("No pending requests.")).toBeVisible();

    // The calendar: the streak line and last week's seeded workout as a day link.
    await page.goto("/profile/calendar");
    await expect(page.getByRole("heading", { name: "Calendar" })).toBeVisible();
    await expect(page.getByText(/week streak/)).toBeVisible();
    await expect(page.getByRole("link", { name: /^Push day, day \d+$/ })).toBeVisible();
    await shot(page, "calendar");
    await expectNoOverflow(page, "Calendar", info);
  });
});
