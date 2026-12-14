import { expect, test } from "@playwright/test";

import { openOnboarding, submitMasterPassword } from "../../helpers/onboarding";

// Throwaway, unencrypted test key.
const SECRET_KEY = "edsk3QoqBuvdamxouPhin7swCvkQNgq4jP5KZPbwWNnwdZpSpJiEbq";

test("imports an account from a secret key", async ({ page }) => {
  test.setTimeout(120_000);
  await openOnboarding(page);

  await page.getByRole("button", { name: "I already have a wallet" }).click();
  await page.getByRole("button", { name: "Import with Secret Key" }).click();
  await page.getByTestId("secret-key").fill(SECRET_KEY);
  await page.getByTestId("restore-continue-button").click();

  await page.getByTestId("name").fill("Secret E2E");
  await page.getByRole("button", { name: "Continue" }).click();

  await submitMasterPassword(page);

  await expect(page.getByText("Account successfully created!")).toBeVisible();
  await expect(page.getByText("Secret E2E", { exact: true })).toBeVisible();
});
