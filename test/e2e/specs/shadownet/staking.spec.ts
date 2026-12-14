import { expect, test } from "@playwright/test";

import { backToHome, delegate, stake, unstake } from "../../helpers/actions";
import { selectNetwork, waitForBalance } from "../../helpers/app";
import { importMnemonic } from "../../helpers/onboarding";
import { getBaker, getDelegate, getStakedBalance } from "../../helpers/tzkt";
import { SEED, derivePkh } from "../../helpers/wallet";

const STAKE_AMOUNT = "1";
const UNSTAKE_AMOUNT = "0.5";
const STAKE_MUTEZ = 1_000_000;

test.skip(!SEED, "requires E2E_WALLET_SEED in .env");

test("stakes and unstakes tez", async ({ page, request }) => {
  test.setTimeout(360_000);
  const wallet = derivePkh(0);

  await importMnemonic(page, { mnemonic: SEED, name: "E2E" });
  await selectNetwork(page, "shadownet");
  await waitForBalance(page);

  // Staking requires a delegate
  if (!(await getDelegate(request, wallet))) {
    const baker = await getBaker(request);
    await delegate(page, baker);
    await expect.poll(() => getDelegate(request, wallet), { timeout: 120_000 }).toBeTruthy();
    await backToHome(page);
  }

  const stakedBefore = await getStakedBalance(request, wallet);

  await stake(page, STAKE_AMOUNT);
  // TzKT can report the staked balance one mutez below the applied amount.
  await expect
    .poll(() => getStakedBalance(request, wallet), { timeout: 120_000 })
    .toBeGreaterThanOrEqual(stakedBefore + STAKE_MUTEZ - 1);

  const stakedBeforeUnstake = await getStakedBalance(request, wallet);

  await backToHome(page);
  await unstake(page, UNSTAKE_AMOUNT);
  await expect
    .poll(() => getStakedBalance(request, wallet), { timeout: 120_000 })
    .toBeLessThan(stakedBeforeUnstake);
});
