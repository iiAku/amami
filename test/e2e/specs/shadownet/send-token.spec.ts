import { type APIRequestContext, type Page, expect, test } from "@playwright/test";

import { signOperation } from "../../helpers/actions";
import { selectNetwork, waitForBalance } from "../../helpers/app";
import { readChainFixtures } from "../../helpers/chain";
import { importMnemonic } from "../../helpers/onboarding";
import { TZKT_API } from "../../helpers/tzkt";
import { SEED, derivePkh } from "../../helpers/wallet";

const fixtures = readChainFixtures();

test.skip(!SEED || !fixtures, "requires E2E_WALLET_SEED and the chain setup");

const getTokenBalance = async (
  request: APIRequestContext,
  { account, contract }: { account: string; contract: string }
): Promise<number> => {
  const response = await request.get(
    `${TZKT_API}/v1/tokens/balances?account=${account}&token.contract=${contract}&token.tokenId=0`
  );
  const balances = await response.json();

  return Number(balances[0]?.balance ?? 0);
};

const tokenRow = (page: Page, { contract, name }: { contract: string; name: string }) =>
  page
    .getByTestId("token-tile")
    .filter({ hasText: name })
    // Balances from previously deployed test contracts share the same name.
    .filter({ hasText: contract.slice(0, 5) });

/**
 * Sends half of the sender's token balance, so the spec can run many times
 * without draining the test wallet.
 */
const sendHalfOfBalance = async (
  page: Page,
  request: APIRequestContext,
  { contract, name, recipient }: { contract: string; name: string; recipient: string }
) => {
  const sender = derivePkh(0);
  const balanceBefore = await getTokenBalance(request, { account: recipient, contract });
  const sendable = Math.max(Math.floor((await getTokenBalance(request, { account: sender, contract })) / 2), 1);

  const row = tokenRow(page, { contract, name });
  await expect(row).toBeVisible({ timeout: 60_000 });
  await row.getByRole("button", { name: "Send" }).click();

  await page.getByPlaceholder("0.000001").fill((sendable / 1_000_000).toFixed(6));
  await page.getByPlaceholder("Enter address or contact name").fill(recipient);
  await page.getByRole("button", { name: "Preview" }).click();
  await signOperation(page);

  await expect
    .poll(() => getTokenBalance(request, { account: recipient, contract }), { timeout: 120_000 })
    .toBe(balanceBefore + sendable);
};

test.beforeEach(async ({ page }) => {
  await importMnemonic(page, { mnemonic: SEED, name: "E2E" });
  await selectNetwork(page, "shadownet");
  await waitForBalance(page);
  await page.goto("/#/tokens");
});

test("sends FA1.2 tokens", async ({ page, request }) => {
  test.setTimeout(240_000);

  await sendHalfOfBalance(page, request, {
    contract: fixtures!.fa12,
    name: "E2E FA1.2",
    recipient: derivePkh(5),
  });
});

test("sends FA2 tokens", async ({ page, request }) => {
  test.setTimeout(240_000);

  await sendHalfOfBalance(page, request, {
    contract: fixtures!.fa2,
    name: fixtures!.tokenName,
    recipient: derivePkh(6),
  });
});
