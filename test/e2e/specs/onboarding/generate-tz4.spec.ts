import { expect, test } from "@playwright/test";

import { openOnboarding, submitMasterPassword } from "../../helpers/onboarding";
import { deriveTz4KeyPair } from "../../helpers/tz4";

test("generates a tz4 address and shows its secret key during backup", async ({ page }) => {
  test.setTimeout(180_000);
  await openOnboarding(page);

  await page.getByRole("button", { name: "Generate tz4 address" }).click();
  await page.getByTestId("name").fill("Generated TZ4");
  await page.getByRole("button", { name: "Continue" }).click();

  await submitMasterPassword(page);

  await expect(page.getByRole("heading", { name: "Record tz4 Secret Key" })).toBeVisible({
    timeout: 30_000,
  });
  const learnMore = page.getByRole("link", {
    name: "Learn more about tz4 addresses",
  });
  await expect(learnMore).toBeVisible();
  await expect(learnMore).toHaveAttribute("href", "https://amami.jtez.xyz/tz4");
  const secretKeyField = page.getByTestId("tz4-secret-key");
  await expect(secretKeyField).toHaveText("********");

  await page.getByTestId("show-tz4-secret-key-button").click();
  const secretKey = (await secretKeyField.innerText()).trim();
  expect(secretKey).toMatch(/^BLsk/);
  const expected = await deriveTz4KeyPair(secretKey);

  const confirm = page.getByRole("button", { name: "OK, I've saved it" });
  await expect(confirm).toBeDisabled();
  await page.getByText("I have saved this secret key").click();
  await expect(confirm).toBeEnabled();
  await confirm.click();

  await expect(page.getByText("tz4 address created!")).toBeVisible({ timeout: 30_000 });
  const tile = page
    .getByTestId("account-tile-container")
    .filter({ hasText: "Generated TZ4" });
  await expect(tile).toBeVisible({ timeout: 30_000 });
  await expect(tile.getByTestId("account-address")).toHaveText(expected.pkh);
});
