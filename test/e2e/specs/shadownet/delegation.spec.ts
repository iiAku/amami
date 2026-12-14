import { expect, test } from "@playwright/test";

import { backToHome, delegate, endDelegation } from "../../helpers/actions";
import { selectNetwork, waitForBalance } from "../../helpers/app";
import { importMnemonic } from "../../helpers/onboarding";
import { getBaker, getDelegate } from "../../helpers/tzkt";
import { SEED, derivePkh } from "../../helpers/wallet";

test.skip(!SEED, "requires E2E_WALLET_SEED in .env");

test("delegates to a baker and ends the delegation", async ({ page, request }) => {
  test.setTimeout(300_000);
  const wallet = derivePkh(0);
  const baker = await getBaker(request, await getDelegate(request, wallet));

  await importMnemonic(page, { mnemonic: SEED, name: "E2E" });
  await selectNetwork(page, "shadownet");
  await waitForBalance(page);

  await delegate(page, baker);
  await expect.poll(() => getDelegate(request, wallet), { timeout: 120_000 }).toBe(baker);

  await backToHome(page);
  await endDelegation(page);
  await expect.poll(() => getDelegate(request, wallet), { timeout: 120_000 }).toBeUndefined();
});
