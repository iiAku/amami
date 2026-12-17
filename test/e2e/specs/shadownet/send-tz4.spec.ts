import { expect, test } from "@playwright/test";

import { signOperation } from "../../helpers/actions";
import { selectNetwork, waitForBalance } from "../../helpers/app";
import { importBlsAccount, openAccountDrawer } from "../../helpers/native-multisig";
import {
  getTezBalance,
  transferTezFromSeed,
  waitForMultisigRevealed,
} from "../../helpers/native-multisig-chain";
import { generateTz4KeyPair } from "../../helpers/tz4";
import { SEED, derivePkh } from "../../helpers/wallet";

const ACCOUNT_NAME = "TZ4 Sender";
const AMOUNT_MUTEZ = 100_000; // 0.1 tez
const FUND_MUTEZ = 1_500_000; // 1.5 tez for the transfer plus fees

test.skip(!SEED, "requires E2E_WALLET_SEED in .env");

test("sends tez from a single tz4 account against shadownet", async ({ page }) => {
  test.setTimeout(300_000);
  const sender = await generateTz4KeyPair();
  const recipient = derivePkh(17);
  const recipientBalanceBefore = await getTezBalance(recipient);

  await transferTezFromSeed({ to: sender.pkh, amountMutez: FUND_MUTEZ });
  await expect
    .poll(() => getTezBalance(sender.pkh), { timeout: 120_000 })
    .toBeGreaterThanOrEqual(FUND_MUTEZ);

  await importBlsAccount(page, { secretKey: sender.secretKey, name: ACCOUNT_NAME });
  await selectNetwork(page, "shadownet");
  await waitForBalance(page);

  const drawer = await openAccountDrawer(page, { name: ACCOUNT_NAME, pkh: sender.pkh });
  await drawer.getByRole("button", { name: "Send" }).click();
  await expect(page.getByTestId("network")).toContainText(/shadownet/i);
  await page.getByPlaceholder("0.000000").fill("0.1");
  await page.getByPlaceholder("Enter address or contact name").fill(recipient);
  await page.getByRole("button", { name: "Preview" }).click();
  await signOperation(page);

  await expect
    .poll(() => getTezBalance(recipient), { timeout: 180_000 })
    .toBe(recipientBalanceBefore + AMOUNT_MUTEZ);
  await waitForMultisigRevealed(sender.pkh, sender.publicKey);
});
