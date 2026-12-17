import { type Page, expect } from "@playwright/test";

export const PASSWORD = "Qwerty123123!23vcxz";

/**
 * Opens the onboarding modal from the welcome screen and accepts the EULA.
 */
export const openOnboarding = async (page: Page) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Get started" }).click();

  await expect(page.getByRole("heading", { name: "Accept to Continue" })).toBeVisible();
  // The checkbox input is sr-only and off-screen, so click its visible control.
  await page.locator('label:has([type="checkbox"]) span[aria-hidden="true"]').click();
  await page.getByRole("button", { name: "Continue" }).click();
};

/**
 * Sets (or verifies) the master password at the end of an onboarding flow.
 */
export const submitMasterPassword = async (page: Page, password = PASSWORD) => {
  await page.getByTestId("password").fill(password);
  await page.getByTestId("confirmation").fill(password);
  await page.getByRole("button", { name: "Submit" }).click();
};

/**
 * Imports an existing mnemonic account group through the onboarding UI and
 * lands on the home page.
 */
const CURVE_LABELS = {
  ed25519: "Ed25519 (tz1) — Default",
  secp256k1: "Secp256k1 (tz2)",
  p256: "P-256 (tz3)",
} as const;

export const importMnemonic = async (
  page: Page,
  {
    mnemonic,
    name,
    curve = "ed25519",
  }: { mnemonic: string; name: string; curve?: keyof typeof CURVE_LABELS }
) => {
  await openOnboarding(page);

  await page.getByRole("button", { name: "I already have a wallet" }).click();
  await page.getByRole("button", { name: "Import with Seed Phrase" }).click();

  const words = mnemonic.trim().split(/\s+/);
  await page.getByTestId("select").selectOption(String(words.length));
  const inputs = page.getByTestId("mnemonic-input");
  for (let index = 0; index < words.length; index += 1) {
    await inputs.nth(index).fill(words[index]);
    await inputs.nth(index).blur();
  }
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByTestId("name").fill(name);
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByTestId("derivation-path-select-input").click();
  await page
    .getByTestId("derivation-path-select-options")
    .getByText("m/44'/1729'/?'/0' — Default")
    .click();
  await page.getByTestId("curve-select-input").click();
  await page.getByTestId("curve-select-options").getByText(CURVE_LABELS[curve]).click();
  await page.getByRole("button", { name: "Continue" }).click();

  await submitMasterPassword(page);

  await expect(page.getByText("Account successfully created!")).toBeVisible();
};
