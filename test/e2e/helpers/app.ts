import { type Page, expect } from "@playwright/test";

/**
 * Switches the current network from the settings drawer and lands back on the
 * home page.
 */
export const selectNetwork = async (page: Page, name: string) => {
  await page.goto("/#/settings");
  await page.getByText("Network Settings").click();
  await page.getByTestId(`network-${name}`).getByRole("heading", { name }).click();
  await page.goto("/#/home");
};

/** Waits until the account balance has been fetched from the indexer. */
export const waitForBalance = (page: Page) =>
  expect(page.getByTestId("balance").first()).toBeVisible({ timeout: 60_000 });
