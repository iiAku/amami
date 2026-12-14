import { type APIRequestContext, expect, test } from "@playwright/test";

import { signOperation } from "../../helpers/actions";
import { selectNetwork, waitForBalance } from "../../helpers/app";
import { readChainFixtures } from "../../helpers/chain";
import { importMnemonic } from "../../helpers/onboarding";
import { TZKT_API } from "../../helpers/tzkt";
import { transferFA2 } from "../../helpers/token";
import { SEED, derivePkh } from "../../helpers/wallet";

const fixtures = readChainFixtures();

test.skip(!SEED || !fixtures, "requires E2E_WALLET_SEED and the chain setup");

const NFT_TOKEN_ID = "1";

const getTokenBalance = async (
  request: APIRequestContext,
  { account, contract }: { account: string; contract: string }
): Promise<number> => {
  const response = await request.get(
    `${TZKT_API}/v1/tokens/balances?account=${account}&token.contract=${contract}` +
      `&token.tokenId=${NFT_TOKEN_ID}`
  );
  const balances = await response.json();

  return Number(balances[0]?.balance ?? 0);
};

test("sends an NFT", async ({ page, request }) => {
  test.setTimeout(300_000);
  const contract = fixtures!.fa2;
  const wallet = derivePkh(0);
  const recipient = derivePkh(1);

  // Keep the spec re-runnable: bring the NFT back if a previous run sent it.
  if ((await getTokenBalance(request, { account: wallet, contract })) === 0) {
    await transferFA2({ contract, fromIndex: 1, to: wallet, tokenId: NFT_TOKEN_ID, amount: "1" });
    await expect
      .poll(() => getTokenBalance(request, { account: wallet, contract }), { timeout: 120_000 })
      .toBe(1);
  }

  await importMnemonic(page, { mnemonic: SEED, name: "E2E" });
  await selectNetwork(page, "shadownet");
  await waitForBalance(page);

  await page.goto("/#/nfts");
  const nftCard = page.getByRole("button", { name: `Open ${fixtures!.nftName}` });
  await expect(nftCard).toBeVisible({ timeout: 60_000 });
  await nftCard.click();

  const sendButton = page.getByRole("dialog").getByRole("button", { name: "Send" });
  // The drawer re-renders while polling, so the button never stabilizes for a
  // regular click. Dispatch it in the DOM and retry if it was detached.
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const clicked = await sendButton
      .evaluate((element: HTMLElement) => {
        element.click();

        return true;
      })
      .catch(() => false);
    if (clicked) {
      break;
    }
    await page.waitForTimeout(250);
  }
  await page.getByPlaceholder("Enter address or contact name").fill(recipient);
  await page.getByRole("button", { name: "Preview" }).click();
  await signOperation(page);

  await expect
    .poll(() => getTokenBalance(request, { account: recipient, contract }), { timeout: 120_000 })
    .toBe(1);
});
