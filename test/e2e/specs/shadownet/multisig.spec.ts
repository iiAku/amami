import { type Page, expect, test } from "@playwright/test";

import { sendTez, signOperation } from "../../helpers/actions";
import { selectNetwork, waitForBalance } from "../../helpers/app";
import { importMnemonic } from "../../helpers/onboarding";
import { getBalance } from "../../helpers/tzkt";
import { SEED, derivePkh } from "../../helpers/wallet";

const MULTISIG_NAME = "Multisig E2E";
const AMOUNT_MUTEZ = 100_000; // 0.1 tez

test.skip(!SEED, "requires E2E_WALLET_SEED in .env");

const openMultisigDrawer = async (page: Page) => {
  await page
    .getByTestId("account-tile-container")
    .filter({ hasText: MULTISIG_NAME })
    .click();

  return page.getByRole("dialog");
};

test("creates a multisig and executes a proposed transfer", async ({ page, request }) => {
  test.setTimeout(600_000);
  const wallet = derivePkh(0);
  const recipient = derivePkh(4);
  const recipientBalanceBefore = await getBalance(request, recipient);

  await importMnemonic(page, { mnemonic: SEED, name: "E2E" });
  await selectNetwork(page, "shadownet");
  await waitForBalance(page);

  // Create the multisig contract (1 approver, threshold 1)
  await page.getByRole("button", { name: "Create New Multisig" }).click();
  await page.getByTestId("multisig-account-name").fill(MULTISIG_NAME);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByTestId("signer-input-0").getByRole("textbox").fill(wallet);
  await page.getByTestId("threshold-input").fill("1");
  await page.getByRole("button", { name: "Review" }).click();
  await signOperation(page, "Submit Contract");
  await page.getByRole("button", { name: "Close", exact: true }).click();

  // Fund the multisig so it can execute the proposed transfer
  const multisigAddress = await page
    .getByTestId("account-tile-container")
    .filter({ hasText: MULTISIG_NAME })
    .getByTestId("account-address")
    .innerText();
  await sendTez(page, { recipient: multisigAddress, amount: "1" });
  await page.getByRole("button", { name: "Close", exact: true }).click();

  // Propose a transfer from the multisig
  await page.goto("/#/home");
  const drawer = await openMultisigDrawer(page);
  await drawer.getByRole("button", { name: "Send" }).click();
  await page.getByPlaceholder("0.000000").fill("0.1");
  await page.getByPlaceholder("Enter address or contact name").fill(recipient);
  await page.getByRole("button", { name: "Preview" }).click();
  await signOperation(page, "Propose Transaction");
  await page.getByRole("button", { name: "Close", exact: true }).click();

  // Execute once the threshold is reached (the proposer's approval counts)
  await page.goto("/#/home");
  const executeDrawer = await openMultisigDrawer(page);
  await executeDrawer.getByTestId("account-card-pending-tab").click();
  const pendingOperation = executeDrawer.getByTestId(/multisig-pending-operation-/);
  await expect(pendingOperation).toBeVisible({ timeout: 60_000 });
  await pendingOperation.getByTestId("multisig-signer-button").click();
  await signOperation(page, /Execute transaction/i);

  await expect
    .poll(() => getBalance(request, recipient), { timeout: 120_000 })
    .toBe(recipientBalanceBefore + AMOUNT_MUTEZ);
});
