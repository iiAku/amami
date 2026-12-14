import { expect, test } from "@playwright/test";

import { openAccountDrawer, signOperation } from "../../helpers/actions";
import { selectNetwork, waitForBalance } from "../../helpers/app";
import { importMnemonic } from "../../helpers/onboarding";
import { getBalance } from "../../helpers/tzkt";
import { SEED, derivePkh } from "../../helpers/wallet";

const AMOUNT_MUTEZ = 100_000; // 0.1 tez

test.skip(!SEED, "requires E2E_WALLET_SEED in .env");

test("sends tez through the wallet against shadownet", async ({ page, request }) => {
  test.setTimeout(240_000);
  const recipient = derivePkh(1);
  const recipientBalanceBefore = await getBalance(request, recipient);

  await importMnemonic(page, { mnemonic: SEED, name: "E2E" });
  await selectNetwork(page, "shadownet");
  await waitForBalance(page);

  const drawer = await openAccountDrawer(page);
  await drawer.getByRole("button", { name: "Send" }).click();

  await expect(page.getByTestId("network")).toContainText(/shadownet/i);
  await page.getByPlaceholder("0.000000").fill("0.1");
  await page.getByPlaceholder("Enter address or contact name").fill(recipient);
  await page.getByRole("button", { name: "Preview" }).click();
  await signOperation(page);

  // The operation is really included in shadownet and indexed by TzKT
  await expect
    .poll(() => getBalance(request, recipient), { timeout: 120_000 })
    .toBe(recipientBalanceBefore + AMOUNT_MUTEZ);
});
