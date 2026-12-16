import { type BrowserContext, type Page, expect, test } from "@playwright/test";

import { selectNetwork } from "../../helpers/app";
import { readChainFixtures } from "../../helpers/chain";
import {
  type NamedAccount,
  type NativeMultisigSetup,
  addSignatureShare,
  clickCreateSigningRequest,
  clickPreviewUntilSignPage,
  copyRevealProofRequest,
  copySigningRequest,
  createNativeMultisig,
  createWalletContext,
  generateOwnedRevealProof,
  getNativeMultisigSetup,
  hasNativeMultisigConfig,
  importBlsAccount,
  openAccountDrawer,
  openRevealProofModal,
  pasteExternalRevealProof,
  saveRevealProof,
  signProposalAsOwned,
  signRevealProofAsExternal,
  signSigningRequestAsExternal,
  submitNativeProposal,
} from "../../helpers/native-multisig";
import {
  fundNativeMultisig,
  getTezBalance,
  waitForMultisigRevealed,
} from "../../helpers/native-multisig-chain";
import { derivePkh } from "../../helpers/wallet";

const fixtures = readChainFixtures();

test.skip(
  !hasNativeMultisigConfig() || !fixtures,
  "requires E2E wallet seed, native multisig BLS keys and chain fixtures"
);

test.describe.configure({ mode: "serial" });

const PARTICIPANT_1_NAME = "External Coordinator";
const PARTICIPANT_2_NAME = "External Participant";
const MULTISIG_NAME = "Native Multisig External E2E";

let user1Context: BrowserContext;
let user2Context: BrowserContext;
let user1Page: Page;
let user2Page: Page;
let setup: NativeMultisigSetup;
let signingRequestJson = "";

const multisigAccount = (): NamedAccount => ({ name: MULTISIG_NAME, pkh: setup.address });

const openAccountAction = async (page: Page, account: NamedAccount, label: string) => {
  const drawer = await openAccountDrawer(page, account);
  await drawer.getByTestId("popover-cta").click();
  await page.getByText(label, { exact: true }).click();
};

test.beforeAll(async ({ browser }) => {
  setup = await getNativeMultisigSetup();
  ({ context: user1Context, page: user1Page } = await createWalletContext(browser));
  ({ context: user2Context, page: user2Page } = await createWalletContext(browser));
  await fundNativeMultisig(setup.address);
});

test.afterAll(async () => {
  await user1Context.close();
  await user2Context.close();
});

test.beforeEach(() => {
  test.setTimeout(360_000);
});

test("imports both keys and rejects duplicate approvers", async () => {
  const [participant1, participant2] = setup.participants;

  await importBlsAccount(user1Page, {
    secretKey: participant1.secretKey,
    name: PARTICIPANT_1_NAME,
  });
  await selectNetwork(user1Page, "shadownet");

  await importBlsAccount(user2Page, {
    secretKey: participant2.secretKey,
    name: PARTICIPANT_2_NAME,
  });
  await selectNetwork(user2Page, "shadownet");

  await user1Page.goto("/#/home");
  await user1Page.getByRole("button", { name: "Create New Multisig" }).click();
  await user1Page.getByTestId("native-multisig-option").click();
  await user1Page.getByTestId("multisig-account-name").fill("Duplicate Approvers");
  await user1Page.getByRole("button", { name: "Continue" }).click();
  await user1Page.getByTestId("signer-input-0").getByRole("textbox").fill(participant1.pkh);
  await user1Page.getByTestId("signer-input-1").getByRole("textbox").fill(participant1.pkh);

  await expect(user1Page.getByTestId("signer-0-error")).toHaveText("Duplicate approver");
  await expect(user1Page.getByTestId("signer-1-error")).toHaveText("Duplicate approver");
  await expect(user1Page.getByRole("button", { name: "Review" })).toBeDisabled();
  await user1Page
    .getByRole("dialog")
    .getByRole("button", { name: "Close", exact: true })
    .first()
    .click();
});

test("creates the native multisig with an external participant", async () => {
  await createNativeMultisig(user1Page, setup, {
    name: MULTISIG_NAME,
    externalParticipant2: true,
  });
  await expect(
    user1Page.getByTestId("account-tile-container").filter({ hasText: MULTISIG_NAME })
  ).toContainText(setup.address);
});

test("collects the reveal proof by exchanging a request and fragment", async () => {
  const [participant1, participant2] = setup.participants;

  await openRevealProofModal(user1Page, multisigAccount());
  const proofRequest = await copyRevealProofRequest(user1Page);
  expect(JSON.parse(proofRequest)).toEqual(
    expect.objectContaining({
      type: "native-multisig-proof-request",
      version: 1,
      multisigAddress: setup.address,
      multisigPublicKey: setup.publicKey,
      networkName: "shadownet",
      participants: [participant1.pkh, participant2.pkh],
    })
  );

  await generateOwnedRevealProof(user1Page, participant1.pkh);
  const fragment = await signRevealProofAsExternal(
    user2Page,
    { name: PARTICIPANT_2_NAME, pkh: participant2.pkh },
    proofRequest
  );
  expect(fragment).toMatch(/^BLsig/);

  await pasteExternalRevealProof(user1Page, participant2.pkh, fragment);
  await saveRevealProof(user1Page);
});

test("rejects invalid reveal proof requests", async () => {
  const [participant1] = setup.participants;
  const account2 = { name: PARTICIPANT_2_NAME, pkh: setup.participants[1].pkh };
  const baseRequest = {
    type: "native-multisig-proof-request",
    version: 1,
    multisigAddress: setup.address,
    multisigPublicKey: setup.publicKey,
    networkName: "shadownet",
    participants: [participant1.pkh, account2.pkh],
  };

  await openAccountAction(user2Page, account2, "Sign reveal proof");
  await user2Page.getByTestId("reveal-proof-request").fill("not json");
  await user2Page.getByRole("button", { name: "Continue" }).click();
  await expect(user2Page.getByTestId("reveal-proof-request-error")).toHaveText(
    "Paste a valid reveal proof request JSON"
  );

  await user2Page
    .getByTestId("reveal-proof-request")
    .fill(JSON.stringify({ ...baseRequest, networkName: "mainnet" }));
  await user2Page.getByRole("button", { name: "Continue" }).click();
  await expect(user2Page.getByTestId("reveal-proof-request-error")).toHaveText(
    "This reveal proof request is for mainnet"
  );

  await user2Page
    .getByTestId("reveal-proof-request")
    .fill(JSON.stringify({ ...baseRequest, participants: [participant1.pkh, setup.address] }));
  await user2Page.getByRole("button", { name: "Continue" }).click();
  await expect(user2Page.getByTestId("reveal-proof-request-error")).toHaveText(
    "This account is not a participant in the requested multisig"
  );
  await user2Page
    .getByRole("dialog")
    .getByRole("button", { name: "Close", exact: true })
    .first()
    .click();
});

test("signs an operation externally and rejects invalid shares", async () => {
  const [participant1, participant2] = setup.participants;
  const recipient = derivePkh(16);
  const balanceBefore = await getTezBalance(recipient);

  const drawer = await openAccountDrawer(user1Page, multisigAccount());
  await drawer.getByRole("button", { name: "Send" }).click();
  await user1Page.getByPlaceholder("0.000000").fill("0.1");
  await user1Page.getByPlaceholder("Enter address or contact name").fill(recipient);
  await clickPreviewUntilSignPage(user1Page);
  await clickCreateSigningRequest(user1Page);
  signingRequestJson = await copySigningRequest(user1Page);

  const shareJson = await signSigningRequestAsExternal(
    user2Page,
    { name: PARTICIPANT_2_NAME, pkh: participant2.pkh },
    signingRequestJson
  );
  const share = JSON.parse(shareJson) as { participant: string; signature: string };
  expect(share.participant).toBe(participant2.pkh);
  expect(share.signature).toMatch(/^BLsig/);

  await user1Page
    .getByTestId("import-signature-share")
    .fill(JSON.stringify({ participant: participant2.pkh, signature: "invalid" }));
  await user1Page.getByRole("button", { name: "Add signature share" }).click();
  await expect(
    user1Page.getByText("The signature share is not a valid BLS signature")
  ).toBeVisible({ timeout: 15_000 });

  await user1Page
    .getByTestId("import-signature-share")
    .fill(JSON.stringify({ participant: setup.address, signature: share.signature }));
  await user1Page.getByRole("button", { name: "Add signature share" }).click();
  await expect(
    user1Page.getByText("The signature belongs to an unknown participant")
  ).toBeVisible({ timeout: 15_000 });

  await addSignatureShare(user1Page, shareJson);
  await signProposalAsOwned(user1Page, participant1.pkh);
  await submitNativeProposal(user1Page);

  await expect
    .poll(() => getTezBalance(recipient), { timeout: 180_000 })
    .toBe(balanceBefore + 100_000);
  await waitForMultisigRevealed(setup.address, setup.publicKey);
});

test("rejects invalid operation signing requests", async () => {
  const [participant1, participant2] = setup.participants;
  const account2 = { name: PARTICIPANT_2_NAME, pkh: participant2.pkh };
  const baseRequest = JSON.parse(signingRequestJson) as Record<string, unknown>;

  await openAccountAction(user2Page, account2, "Sign operation request");
  await user2Page.getByTestId("signing-request").fill("not json");
  await user2Page.getByRole("button", { name: "Continue" }).click();
  await expect(user2Page.getByTestId("signing-request-error")).toHaveText(
    "Paste a valid signing request JSON"
  );

  await user2Page
    .getByTestId("signing-request")
    .fill(JSON.stringify({ ...baseRequest, networkName: "mainnet" }));
  await user2Page.getByRole("button", { name: "Continue" }).click();
  await expect(user2Page.getByTestId("signing-request-error")).toHaveText(
    "This signing request is for mainnet"
  );

  await user2Page
    .getByTestId("signing-request")
    .fill(JSON.stringify({ ...baseRequest, participants: [participant1.pkh, setup.address] }));
  await user2Page.getByRole("button", { name: "Continue" }).click();
  await expect(user2Page.getByTestId("signing-request-error")).toHaveText(
    "This account is not a participant in the requested multisig"
  );
  await user2Page
    .getByRole("dialog")
    .getByRole("button", { name: "Close", exact: true })
    .first()
    .click();
});
