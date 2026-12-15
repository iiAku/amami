import { expect, test } from "@playwright/test";

import { backToHome, delegate, stake, unstake } from "../../helpers/actions";
import { selectNetwork, waitForBalance } from "../../helpers/app";
import { importMnemonic } from "../../helpers/onboarding";
import {
  type StakingAction,
  getBaker,
  getDelegate,
  getStakedBalance,
  getStakingActions,
} from "../../helpers/tzkt";
import { SEED, derivePkh } from "../../helpers/wallet";

const STAKE_AMOUNT = "1";
const UNSTAKE_AMOUNT = "0.5";
const STAKE_MUTEZ = 1_000_000;
const UNSTAKE_MUTEZ = 500_000;

// TzKT derives `stakedBalance` from the on-chain fractional representation, so
// the reported value can drift a few mutez from the exact requested amount.
const BALANCE_DRIFT_TOLERANCE = 100;

test.skip(!SEED, "requires E2E_WALLET_SEED in .env");

const countApplied = (actions: StakingAction[], action: StakingAction["action"], amount: number) =>
  actions.filter(
    op => op.action === action && op.status === "applied" && op.requestedAmount === amount
  ).length;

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
  const stakesBefore = countApplied(
    await getStakingActions(request, wallet),
    "stake",
    STAKE_MUTEZ
  );

  await stake(page, STAKE_AMOUNT);

  // The staking operation is applied on chain...
  await expect
    .poll(
      async () => countApplied(await getStakingActions(request, wallet), "stake", STAKE_MUTEZ),
      { timeout: 120_000 }
    )
    .toBeGreaterThan(stakesBefore);
  // ...and reflected by the indexer (allowing for rounding drift).
  await expect
    .poll(() => getStakedBalance(request, wallet), { timeout: 120_000 })
    .toBeGreaterThanOrEqual(stakedBefore + STAKE_MUTEZ - BALANCE_DRIFT_TOLERANCE);

  const stakedBeforeUnstake = await getStakedBalance(request, wallet);
  const unstakesBefore = countApplied(
    await getStakingActions(request, wallet),
    "unstake",
    UNSTAKE_MUTEZ
  );

  await backToHome(page);
  await unstake(page, UNSTAKE_AMOUNT);

  await expect
    .poll(
      async () =>
        countApplied(await getStakingActions(request, wallet), "unstake", UNSTAKE_MUTEZ),
      { timeout: 120_000 }
    )
    .toBeGreaterThan(unstakesBefore);
  await expect
    .poll(() => getStakedBalance(request, wallet), { timeout: 120_000 })
    .toBeLessThanOrEqual(stakedBeforeUnstake - UNSTAKE_MUTEZ + BALANCE_DRIFT_TOLERANCE);
});
