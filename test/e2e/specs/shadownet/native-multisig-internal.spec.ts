import { type BrowserContext, type Page, expect, test } from "@playwright/test";

import { selectNetwork } from "../../helpers/app";
import { readChainFixtures } from "../../helpers/chain";
import {
  type NamedAccount,
  type NativeMultisigSetup,
  clickAndReadClipboard,
  clickCreateSigningRequest,
  clickPreviewUntilSignPage,
  createNativeMultisig,
  createWalletContext,
  getNativeMultisigSetup,
  hasNativeMultisigConfig,
  importBlsAccount,
  openPublicInfo,
  prepareRevealProofAsOwned,
  signNativeProposalInternally,
} from "../../helpers/native-multisig";
import {
  fundNativeMultisig,
  getTezBalance,
  getTokenBalanceRaw,
  hasFinalizableUnstake,
  prepareNativeMultisigTokens,
  waitForMultisigRevealed,
} from "../../helpers/native-multisig-chain";
import {
  addTezToBatch,
  delegateMultisigInternally,
  endMultisigDelegationInternally,
  loadCsvToBatch,
  openBatchSigningRequest,
  openEarnStakingPanel,
  selectAccountFilter,
  sendTezFromMultisigInternally,
  stakeMultisigInternally,
  unstakeMultisigInternally,
} from "../../helpers/native-multisig-flows";
import {
  getBaker,
  getDelegate,
  getStakedBalance,
  getStakingActions,
} from "../../helpers/tzkt";
import { derivePkh } from "../../helpers/wallet";

const fixtures = readChainFixtures();

test.skip(
  !hasNativeMultisigConfig() || !fixtures,
  "requires E2E wallet seed, native multisig BLS keys and chain fixtures"
);

test.describe.configure({ mode: "serial" });

const PARTICIPANT_1_NAME = "TZ4 Participant 1";
const PARTICIPANT_2_NAME = "TZ4 Participant 2";
const MULTISIG_NAME = "Native Multisig E2E";
const BALANCE_DRIFT_TOLERANCE = 100;

const truncateMiddle = (value: string, length = 36) => {
  if (value.length <= length) {
    return value;
  }
  const visible = length - 1;
  const start = Math.ceil(visible / 2);
  const end = Math.floor(visible / 2);

  return `${value.slice(0, start)}…${value.slice(-end)}`;
};

let context: BrowserContext;
let page: Page;
let setup: NativeMultisigSetup;

const multisigAccount = (): NamedAccount => ({ name: MULTISIG_NAME, pkh: setup.address });

test.beforeAll(async ({ browser }) => {
  setup = await getNativeMultisigSetup();
  ({ context, page } = await createWalletContext(browser));
  await fundNativeMultisig(setup.address);
});

test.afterAll(async () => {
  await context.close();
});

test.beforeEach(() => {
  test.setTimeout(360_000);
});

test("imports both tz4 accounts and creates the native multisig", async () => {
  await importBlsAccount(page, {
    secretKey: setup.participants[0].secretKey,
    name: PARTICIPANT_1_NAME,
  });
  await selectNetwork(page, "shadownet");
  await importBlsAccount(page, {
    secretKey: setup.participants[1].secretKey,
    name: PARTICIPANT_2_NAME,
    additional: true,
  });
  await createNativeMultisig(page, setup, { name: MULTISIG_NAME });

  await expect(
    page.getByTestId("account-tile-container").filter({ hasText: MULTISIG_NAME })
  ).toContainText(setup.address);
});

test("shows public info and saves the reveal proof for both participants", async () => {
  await openPublicInfo(page, multisigAccount());

  await expect(page.getByTestId("multisig-public-key")).toContainText(
    truncateMiddle(setup.publicKey)
  );
  await expect(page.getByTestId("multisig-public-key").getByTitle(setup.publicKey)).toBeVisible();
  await expect(page.getByTestId("multisig-reveal-proof")).toContainText("Not collected yet");

  for (const [index, participant] of setup.participants.entries()) {
    await expect(page.getByTestId(`participant-${index}-address`)).toContainText(
      participant.pkh
    );
    await expect(page.getByTestId(`participant-${index}-public-key`)).toContainText(
      truncateMiddle(participant.publicKey)
    );
    await expect(
      page.getByTestId(`participant-${index}-public-key`).getByTitle(participant.publicKey)
    ).toBeVisible();
  }

  const copiedPublicKey = await clickAndReadClipboard(page, () =>
    page.getByRole("button", { name: "Copy public key" }).click()
  );
  expect(copiedPublicKey).toBe(setup.publicKey);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Close", exact: true })
    .first()
    .click();

  await prepareRevealProofAsOwned(page, setup, multisigAccount());

  await openPublicInfo(page, multisigAccount());
  await expect(page.getByTestId("multisig-reveal-proof")).not.toContainText(
    "Not collected yet"
  );
  const revealProof = await clickAndReadClipboard(page, () =>
    page.getByRole("button", { name: "Copy reveal proof" }).click()
  );
  expect(revealProof).toMatch(/^BLsig/);
  await expect(page.getByTestId("multisig-reveal-proof")).toContainText(
    truncateMiddle(revealProof)
  );
  await expect(page.getByTestId("multisig-reveal-proof").getByTitle(revealProof)).toBeVisible();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Close", exact: true })
    .first()
    .click();
});

test("sends tez from the multisig and reveals it on chain", async () => {
  const recipient = derivePkh(8);
  const balanceBefore = await getTezBalance(recipient);

  await sendTezFromMultisigInternally(page, setup, multisigAccount(), {
    recipient,
    amount: "0.1",
  });

  await expect
    .poll(() => getTezBalance(recipient), { timeout: 180_000 })
    .toBe(balanceBefore + 100_000);
  await waitForMultisigRevealed(setup.address, setup.publicKey);
});

test("signs a batch with manual tez transfers and CSV rows", async () => {
  const recipients = [10, 11, 12, 13].map(derivePkh);
  const amounts = [10_000, 20_000, 30_000, 40_000];
  const balancesBefore = await Promise.all(recipients.map(getTezBalance));

  await addTezToBatch(page, multisigAccount(), {
    recipient: recipients[0],
    amount: "0.01",
  });
  await addTezToBatch(page, multisigAccount(), {
    recipient: recipients[1],
    amount: "0.02",
  });
  await loadCsvToBatch(
    page,
    multisigAccount(),
    `${recipients[2]},0.03\n${recipients[3]},0.04\n`
  );
  await openBatchSigningRequest(page, setup);
  await signNativeProposalInternally(page, setup);

  for (const [index, recipient] of recipients.entries()) {
    await expect
      .poll(() => getTezBalance(recipient), { timeout: 180_000 })
      .toBe(balancesBefore[index] + amounts[index]);
  }
});

test("sends FA1.2, FA2 and NFT assets from the multisig", async () => {
  await prepareNativeMultisigTokens(setup.address);
  const tokenRecipient = derivePkh(14);
  const nftRecipient = derivePkh(1);

  const fa12Before = await getTokenBalanceRaw(
    tokenRecipient,
    fixtures!.fa12,
    "0"
  );
  await page.goto("/#/tokens");
  await selectAccountFilter(page, MULTISIG_NAME);
  const fa12Row = page
    .getByTestId("token-tile")
    .filter({ hasText: "E2E FA1.2" })
    .filter({ hasText: fixtures!.fa12.slice(0, 5) });
  await expect(fa12Row).toBeVisible({ timeout: 120_000 });
  await fa12Row.getByRole("button", { name: "Send" }).click();
  await page.getByPlaceholder("0.000001").fill("0.000005");
  await page.getByPlaceholder("Enter address or contact name").fill(tokenRecipient);
  await clickPreviewUntilSignPage(page);
  await clickCreateSigningRequest(page);
  await signNativeProposalInternally(page, setup);
  await expect
    .poll(() => getTokenBalanceRaw(tokenRecipient, fixtures!.fa12, "0"), {
      timeout: 180_000,
    })
    .toBe(fa12Before + 5);

  const fa2Before = await getTokenBalanceRaw(tokenRecipient, fixtures!.fa2, "0");
  await page.goto("/#/tokens");
  await selectAccountFilter(page, MULTISIG_NAME);
  const fa2Row = page
    .getByTestId("token-tile")
    .filter({ hasText: fixtures!.tokenName })
    .filter({ hasText: fixtures!.fa2.slice(0, 5) });
  await expect(fa2Row).toBeVisible({ timeout: 120_000 });
  await fa2Row.getByRole("button", { name: "Send" }).click();
  await page.getByPlaceholder("0.000001").fill("0.000005");
  await page.getByPlaceholder("Enter address or contact name").fill(tokenRecipient);
  await clickPreviewUntilSignPage(page);
  await clickCreateSigningRequest(page);
  await signNativeProposalInternally(page, setup);
  await expect
    .poll(() => getTokenBalanceRaw(tokenRecipient, fixtures!.fa2, "0"), {
      timeout: 180_000,
    })
    .toBe(fa2Before + 5);

  await page.goto("/#/nfts");
  await selectAccountFilter(page, MULTISIG_NAME);
  const nftCard = page.getByRole("button", { name: `Open ${fixtures!.nftName}` });
  await expect(nftCard).toBeVisible({ timeout: 120_000 });
  const sendButton = page.getByRole("dialog").getByRole("button", { name: "Send" });
  await expect(async () => {
    if (!(await sendButton.isVisible())) {
      await nftCard.click();
    }
    await sendButton.evaluate((element: HTMLElement) => element.click());
    await expect(page.getByPlaceholder("Enter address or contact name")).toBeVisible({
      timeout: 5_000,
    });
  }).toPass({ timeout: 60_000 });
  await page.getByPlaceholder("Enter address or contact name").fill(nftRecipient);
  await clickPreviewUntilSignPage(page);
  await clickCreateSigningRequest(page);
  await signNativeProposalInternally(page, setup);
  await expect
    .poll(() => getTokenBalanceRaw(nftRecipient, fixtures!.fa2, "1"), {
      timeout: 180_000,
    })
    .toBe(1);
});

test("delegates and ends the delegation from the multisig", async ({ request }) => {
  const baker = await getBaker(request, await getDelegate(request, setup.address));

  await delegateMultisigInternally(page, setup, multisigAccount(), baker);
  await expect
    .poll(() => getDelegate(request, setup.address), { timeout: 180_000 })
    .toBe(baker);

  await endMultisigDelegationInternally(page, setup, multisigAccount());
  await expect
    .poll(() => getDelegate(request, setup.address), { timeout: 180_000 })
    .toBeUndefined();
});

test("stakes and unstakes tez from the multisig", async ({ request }) => {
  const baker = await getBaker(request, await getDelegate(request, setup.address));
  await delegateMultisigInternally(page, setup, multisigAccount(), baker);
  await expect
    .poll(() => getDelegate(request, setup.address), { timeout: 180_000 })
    .toBe(baker);

  const stakedBefore = await getStakedBalance(request, setup.address);
  const stakeActionsBefore = (await getStakingActions(request, setup.address)).filter(
    operation =>
      operation.action === "stake" &&
      operation.status === "applied" &&
      operation.requestedAmount === 1_000_000
  ).length;

  await stakeMultisigInternally(page, setup, multisigAccount(), "1");

  await expect
    .poll(async () =>
      (await getStakingActions(request, setup.address)).filter(
        operation =>
          operation.action === "stake" &&
          operation.status === "applied" &&
          operation.requestedAmount === 1_000_000
      ).length,
      { timeout: 180_000 }
    )
    .toBeGreaterThan(stakeActionsBefore);
  await expect
    .poll(() => getStakedBalance(request, setup.address), { timeout: 180_000 })
    .toBeGreaterThanOrEqual(stakedBefore + 1_000_000 - BALANCE_DRIFT_TOLERANCE);

  const stakedBeforeUnstake = await getStakedBalance(request, setup.address);
  await unstakeMultisigInternally(page, setup, multisigAccount(), "0.5");

  await expect
    .poll(() => getStakedBalance(request, setup.address), { timeout: 180_000 })
    .toBeLessThanOrEqual(
      stakedBeforeUnstake - 500_000 + BALANCE_DRIFT_TOLERANCE
    );
});

test("finalizes an unstake when a request is finalizable", async () => {
  test.skip(
    !(await hasFinalizableUnstake(setup.address)),
    "No finalizable unstake request: Shadownet needs 3 cycles before finalization"
  );

  const drawer = await openEarnStakingPanel(page, multisigAccount());
  const finalize = drawer.getByRole("button", { name: "Finalize" });
  await expect(finalize).toBeVisible({ timeout: 120_000 });
  await finalize.click();
  await clickCreateSigningRequest(page);
  await signNativeProposalInternally(page, setup);
});
