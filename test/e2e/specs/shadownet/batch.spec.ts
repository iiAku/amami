import { type Page, expect, test } from "@playwright/test";

import { openAccountDrawer, signOperation } from "../../helpers/actions";
import { selectNetwork, waitForBalance } from "../../helpers/app";
import { importMnemonic } from "../../helpers/onboarding";
import { getBalance } from "../../helpers/tzkt";
import { SEED, derivePkh } from "../../helpers/wallet";

test.skip(!SEED, "requires E2E_WALLET_SEED in .env");

const addToBatch = async (
  page: Page,
  { recipient, amount }: { recipient: string; amount: string }
) => {
  await page.goto("/#/home");
  const drawer = await openAccountDrawer(page);
  await drawer.getByRole("button", { name: "Send" }).click();

  await page.getByPlaceholder("0.000000").fill(amount);
  await page.getByPlaceholder("Enter address or contact name").fill(recipient);
  await page.getByRole("button", { name: "Insert Into Batch" }).click();
  await expect(page.getByText("Transaction added to batch!")).toBeVisible();
};

test("signs a batch with two tez transfers", async ({ page, request }) => {
  test.setTimeout(240_000);
  const recipients = [derivePkh(2), derivePkh(3)] as const;
  const amounts = [100_000, 50_000] as const; // 0.1 and 0.05 tez
  const balancesBefore = await Promise.all(recipients.map(pkh => getBalance(request, pkh)));

  await importMnemonic(page, { mnemonic: SEED, name: "E2E" });
  await selectNetwork(page, "shadownet");
  await waitForBalance(page);

  await addToBatch(page, { recipient: recipients[0], amount: "0.1" });
  await addToBatch(page, { recipient: recipients[1], amount: "0.05" });

  await page.goto("/#/batch");
  await page.getByRole("button", { name: "Submit Batch" }).click();
  await signOperation(page);

  for (const [index, recipient] of recipients.entries()) {
    await expect
      .poll(() => getBalance(request, recipient), { timeout: 120_000 })
      .toBe(balancesBefore[index] + amounts[index]);
  }
});
