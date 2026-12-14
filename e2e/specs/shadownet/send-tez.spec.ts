import { type APIRequestContext, expect, test } from "@playwright/test";

import { selectNetwork, waitForBalance } from "../../helpers/app";
import { PASSWORD, importMnemonic } from "../../helpers/onboarding";
import { SEED, derivePkh } from "../../helpers/wallet";

const TZKT_API = "https://api.shadownet.tzkt.io";

const AMOUNT_MUTEZ = 100_000; // 0.1 tez

test.skip(!SEED, "requires E2E_WALLET_SEED in .env");

const getBalance = async (request: APIRequestContext, pkh: string): Promise<number> => {
  const response = await request.get(`${TZKT_API}/v1/accounts/${pkh}`);

  if (!response.ok()) {
    return 0;
  }

  const account = await response.json().catch(() => ({}));

  return account.balance ?? 0;
};

test("sends tez through the wallet against shadownet", async ({ page, request }) => {
  test.setTimeout(240_000);

  const recipient = derivePkh(1);
  const recipientBalanceBefore = await getBalance(request, recipient);

  await importMnemonic(page, { mnemonic: SEED, name: "E2E" });
  await selectNetwork(page, "shadownet");
  await waitForBalance(page);

  // Send 0.1 tez from the account drawer
  await page.getByTestId("account-tile-container").first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Send" }).click();

  await expect(page.getByTestId("network")).toContainText(/shadownet/i);
  await page.getByPlaceholder("0.000000").fill("0.1");
  await page.getByPlaceholder("Enter address or contact name").fill(recipient);
  await page.getByRole("button", { name: "Preview" }).click();

  // Sign with the master password
  await page.getByTestId("password").fill(PASSWORD);
  await page.getByRole("button", { name: "Confirm Transaction" }).click();

  await expect(page.getByRole("heading", { name: "Operation Submitted" })).toBeVisible();

  // The operation is really included in shadownet and indexed by TzKT
  await expect
    .poll(() => getBalance(request, recipient), { timeout: 120_000 })
    .toBe(recipientBalanceBefore + AMOUNT_MUTEZ);
});
