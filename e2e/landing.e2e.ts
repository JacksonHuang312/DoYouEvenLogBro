import { expect, test } from "@playwright/test";
import { expectNoOverflow, expectTapTargets, shot } from "./helpers";

/*
 * The landing page (GAME_DESIGN.md 13.52): signed-out visitors see it at "/", and its buttons lead to
 * the sign-in page at /signin, opening on "Create account" for the sign-up buttons.
 */

test("signed-out visitors see the landing page and can reach sign-up and sign-in", async ({ page }, info) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Lift real weight/i })).toBeVisible();
  await shot(page, "landing");
  await expectNoOverflow(page, "Landing", info);
  await expectTapTargets(page.locator("header, section").first(), "Landing header", info);

  await page.getByRole("link", { name: "Create free account" }).click();
  await page.waitForURL("**/signin?mode=signup");
  await expect(page.getByRole("tab", { name: "Create account" })).toHaveAttribute("aria-selected", "true");

  await page.goto("/");
  await page.getByRole("link", { name: "Sign in" }).click();
  await page.waitForURL("**/signin");
  await expect(page.getByRole("tab", { name: "Sign in" })).toHaveAttribute("aria-selected", "true");
});
