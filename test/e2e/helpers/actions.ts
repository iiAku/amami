import { type Page, expect } from "@playwright/test";

import { PASSWORD } from "./onboarding";

/** Opens the first account drawer and returns the drawer locator. */
export const openAccountDrawer = async (page: Page) => {
  await page.getByTestId("account-tile-container").first().click();

  return page.getByRole("dialog");
};

/** Fills the sign page password and confirms the operation. */
export const signOperation = async (
  page: Page,
  buttonName: string | RegExp = /Confirm Transaction|Submit Batch/
) => {
  await page.getByTestId("password").fill(PASSWORD);
  await page.getByRole("dialog").getByRole("button", { name: buttonName }).click();

  // Estimation + injection can take >10s against a slow public RPC.
  await expect(page.getByRole("heading", { name: "Operation Submitted" })).toBeVisible({
    timeout: 30_000,
  });
};

/** Closes the success dialog and returns to the home page. */
export const backToHome = async (page: Page) => {
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.goto("/#/home");
};

/** Derives a new account from the first mnemonic group. */
export const deriveAccount = async (page: Page, name: string) => {
  await page.goto("/#/home");
  const group = page.getByTestId(/^account-group-Seedphrase/).first();
  await group.getByRole("button", { name: "More options" }).click();
  await page.getByRole("button", { name: "Create", exact: true }).click();

  await page.getByTestId("name").fill(name);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByTestId("password").fill(PASSWORD);
  await page.getByRole("button", { name: "Submit" }).click();

  await expect(page.getByText(/New account created!/)).toBeVisible();
};

export const sendTez = async (
  page: Page,
  { recipient, amount }: { recipient: string; amount: string }
) => {
  const drawer = await openAccountDrawer(page);
  await drawer.getByRole("button", { name: "Send" }).click();

  await page.getByPlaceholder("0.000000").fill(amount);
  await page.getByPlaceholder("Enter address or contact name").fill(recipient);
  await page.getByRole("button", { name: "Preview" }).click();
  await signOperation(page);
};

export const delegate = async (page: Page, baker: string) => {
  const drawer = await openAccountDrawer(page);
  await drawer.getByRole("button", { name: "Delegate" }).click();
  await page.getByRole("button", { name: /Continue|I understand/ }).click();

  const bakerField = page.getByTestId("address-autocomplete-baker");
  const clearBaker = bakerField.getByTestId("clear-selected-button");
  if (await clearBaker.isVisible()) {
    await clearBaker.click();
  }
  await bakerField.getByRole("textbox").fill(baker);
  await page.getByRole("button", { name: "Preview" }).click();
  await signOperation(page);
};

export const endDelegation = async (page: Page) => {
  const drawer = await openAccountDrawer(page);
  await drawer.getByTestId("account-card-earn-tab").click();
  await drawer.getByTestId("end-delegation-button").click();

  await page.getByRole("button", { name: "Preview" }).click();
  await signOperation(page);
};

const openStakingPanel = async (page: Page) => {
  const drawer = await openAccountDrawer(page);
  await drawer.getByTestId("account-card-earn-tab").click();
  await drawer.getByTestId("rewards-section-staking").click();

  return drawer;
};

export const stake = async (page: Page, amount: string) => {
  const drawer = await openStakingPanel(page);
  const stakeButton = drawer.getByRole("button", { name: "Stake", exact: true });
  await expect(stakeButton).toBeEnabled({ timeout: 60_000 });
  await stakeButton.click();

  await page.locator('label:has([type="checkbox"]) span[aria-hidden="true"]').click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByPlaceholder("0.000000").fill(amount);
  await page.getByRole("button", { name: "Preview" }).click();
  await signOperation(page);
};

export const unstake = async (page: Page, amount: string) => {
  const drawer = await openStakingPanel(page);
  const unstakeButton = drawer.getByRole("button", { name: "Unstake" });
  await expect(unstakeButton).toBeEnabled({ timeout: 60_000 });
  await unstakeButton.click();

  await page.getByRole("button", { name: "I understand" }).click();
  await page.getByPlaceholder("0.000000").fill(amount);
  await page.getByRole("button", { name: "Preview" }).click();
  await signOperation(page);
};
