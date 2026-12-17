import { expect, test } from "@playwright/test";

import { openOnboarding, submitMasterPassword } from "../../helpers/onboarding";

test("creates a new wallet without the dev bypass", async ({ page }) => {
  test.setTimeout(180_000);
  await openOnboarding(page);

  await page.getByRole("button", { name: "Create a new Account" }).click();
  await page.getByRole("button", { name: "I understand" }).click();

  // Record the seed phrase
  await page.getByTestId("show-seedphrase-button").click();
  const words: string[] = [];
  for (let index = 0; index < 24; index += 1) {
    words.push(await page.getByTestId(`mnemonic-word-${index}`).innerText());
  }
  await page.getByRole("button", { name: "OK, I've recorded it" }).click();

  // Verify five random words through the form
  const indexes = page.getByTestId("mnemonic-index");
  const inputs = page.getByTestId("mnemonic-input");
  for (let position = 0; position < 5; position += 1) {
    const wordIndex = Number(await indexes.nth(position).innerText()) - 1;
    await inputs.nth(position).fill(words[wordIndex]);
    await inputs.nth(position).blur();
  }
  await page.getByRole("button", { name: "Continue" }).click();

  // Account name and default derivation path
  await page.getByTestId("name").fill("Created E2E");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByTestId("derivation-path-select-input").click();
  await page
    .getByTestId("derivation-path-select-options")
    .getByText("m/44'/1729'/?'/0' — Default")
    .click();
  await page.getByRole("button", { name: "Continue" }).click();

  await submitMasterPassword(page);

  await expect(page.getByText("Account successfully created!")).toBeVisible();
  await expect(page.getByText("Created E2E", { exact: true })).toBeVisible();
});
