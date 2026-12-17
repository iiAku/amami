import { type APIRequestContext, type Page, expect, test } from "@playwright/test";

import { signOperation } from "../../helpers/actions";
import { selectNetwork, waitForBalance } from "../../helpers/app";
import { openAccountDrawer } from "../../helpers/native-multisig";
import {
  getTezBalance,
  transferTezFromSeed,
  waitForMultisigRevealed,
} from "../../helpers/native-multisig-chain";
import { importMnemonic } from "../../helpers/onboarding";
import { getBalance } from "../../helpers/tzkt";
import { SEED, deriveCurveAccount, derivePkh } from "../../helpers/wallet";

const AMOUNT_MUTEZ = 100_000; // 0.1 tez
const FUND_MUTEZ = 1_500_000; // 1.5 tez for the transfer plus reveal and fees

test.skip(!SEED, "requires E2E_WALLET_SEED in .env");

test.describe("tz2 and tz3 transactions against shadownet", () => {
  test("reveals and sends tez from a derived tz2 account", async ({ page, request }) => {
    await runCurveTransaction({
      curve: "secp256k1",
      recipientIndex: 18,
      page,
      request,
    });
  });

  test("reveals and sends tez from a derived tz3 account", async ({ page, request }) => {
    await runCurveTransaction({
      curve: "p256",
      recipientIndex: 19,
      page,
      request,
    });
  });
});

const runCurveTransaction = async ({
  curve,
  recipientIndex,
  page,
  request,
}: {
  curve: "secp256k1" | "p256";
  recipientIndex: number;
  page: Page;
  request: APIRequestContext;
}) => {
  test.setTimeout(300_000);
  const sender = deriveCurveAccount(curve);
  const recipient = derivePkh(recipientIndex);
  const recipientBalanceBefore = await getBalance(request, recipient);
  const accountName = `E2E ${curve}`;

  await transferTezFromSeed({ to: sender.publicKeyHash, amountMutez: FUND_MUTEZ });
  await expect
    .poll(() => getTezBalance(sender.publicKeyHash), { timeout: 120_000 })
    .toBeGreaterThanOrEqual(FUND_MUTEZ);

  await importMnemonic(page, { mnemonic: SEED, name: accountName, curve });
  await selectNetwork(page, "shadownet");
  await waitForBalance(page);

  const drawer = await openAccountDrawer(page, {
    name: accountName,
    pkh: sender.publicKeyHash,
  });
  await drawer.getByRole("button", { name: "Send" }).click();
  await expect(page.getByTestId("network")).toContainText(/shadownet/i);
  await page.getByPlaceholder("0.000000").fill("0.1");
  await page.getByPlaceholder("Enter address or contact name").fill(recipient);
  await page.getByRole("button", { name: "Preview" }).click();
  await signOperation(page);

  await expect
    .poll(() => getBalance(request, recipient), { timeout: 180_000 })
    .toBe(recipientBalanceBefore + AMOUNT_MUTEZ);
  await waitForMultisigRevealed(sender.publicKeyHash, sender.publicKey);
};
