import { type APIRequestContext, expect, test } from "@playwright/test";

import { selectNetwork, waitForBalance } from "../../helpers/app";
import { PASSWORD, importMnemonic } from "../../helpers/onboarding";
import { SEED, derivePkh } from "../../helpers/wallet";

const TZKT_API = "https://api.shadownet.tzkt.io";

test.skip(!SEED, "requires E2E_WALLET_SEED in .env");

const getDelegate = async (
  request: APIRequestContext,
  pkh: string
): Promise<string | undefined> => {
  const response = await request.get(`${TZKT_API}/v1/accounts/${pkh}`);
  if (!response.ok()) {
    return undefined;
  }
  const account = await response.json().catch(() => ({}));

  return account.delegate?.address;
};

// The chain rejects delegating to the current delegate (`delegate.unchanged`).
const getBaker = async (
  request: APIRequestContext,
  currentDelegate?: string
): Promise<string> => {
  const response = await request.get(
    `${TZKT_API}/v1/delegates?active=true&select=address&limit=10`
  );
  const bakers: string[] = await response.json();

  return bakers.find(baker => baker !== currentDelegate) ?? bakers[0];
};

test("delegates to a baker and ends the delegation", async ({ page, request }) => {
  test.setTimeout(300_000);
  const wallet = derivePkh(0);
  const baker = await getBaker(request, await getDelegate(request, wallet));

  await importMnemonic(page, { mnemonic: SEED, name: "E2E" });
  await selectNetwork(page, "shadownet");
  await waitForBalance(page);

  // Delegate
  await page.getByTestId("account-tile-container").first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Delegate" }).click();
  await page.getByRole("button", { name: /Continue|I understand/ }).click();
  const bakerField = page.getByTestId("address-autocomplete-baker");
  const clearBaker = bakerField.getByTestId("clear-selected-button");
  if (await clearBaker.isVisible()) {
    await clearBaker.click();
  }
  await bakerField.getByRole("textbox").fill(baker);
  await page.getByRole("button", { name: "Preview" }).click();
  await page.getByTestId("password").fill(PASSWORD);
  await page.getByRole("button", { name: "Confirm Transaction" }).click();
  await expect(page.getByRole("heading", { name: "Operation Submitted" })).toBeVisible();

  await expect.poll(() => getDelegate(request, wallet), { timeout: 120_000 }).toBe(baker);

  // End delegation
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.goto("/#/home");
  await page.getByTestId("account-tile-container").first().click();
  await page.getByTestId("account-card-earn-tab").click();
  await page.getByTestId("end-delegation-button").click();
  await page.getByRole("button", { name: "Preview" }).click();
  await page.getByTestId("password").fill(PASSWORD);
  await page.getByRole("button", { name: "Confirm Transaction" }).click();
  await expect(page.getByRole("heading", { name: "Operation Submitted" })).toBeVisible();

  await expect.poll(() => getDelegate(request, wallet), { timeout: 120_000 }).toBeUndefined();
});
