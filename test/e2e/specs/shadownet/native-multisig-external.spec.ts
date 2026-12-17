import { type BrowserContext, type Page, expect, test } from "@playwright/test";

import { selectNetwork } from "../../helpers/app";
import { readChainFixtures } from "../../helpers/chain";
import {
  type NamedAccount,
  type NativeMultisigSetup,
  addSignatureShare,
  clickAndReadClipboard,
  clickCreateSigningRequest,
  clickPreviewUntilSignPage,
  collectProofAsCoordinator,
  completeParticipantSetup,
  continueParticipantWithInvite,
  copySigningRequest,
  createNativeMultisigAsCoordinator,
  createWalletContext,
  finishCoordinatorSetup,
  generateParticipantFragment,
  getNativeMultisigSetup,
  goToRequestSignatures,
  hasNativeMultisigConfig,
  importBlsAccount,
  openAccountDrawer,
  openNativeMultisigSetupWizard,
  participantPackageJson,
  signSelectedLocals,
  signSigningRequestAsExternal,
  startParticipantSetup,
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
const PARTICIPANT_MULTISIG_NAME = "Native Multisig";

let user1Context: BrowserContext;
let user2Context: BrowserContext;
let user1Page: Page;
let user2Page: Page;
let setup: NativeMultisigSetup;
let signingRequestJson = "";
let readyJson = "";

const multisigAccount = (): NamedAccount => ({ name: MULTISIG_NAME, pkh: setup.address });
const participantMultisigAccount = (): NamedAccount => ({
  name: PARTICIPANT_MULTISIG_NAME,
  pkh: setup.address,
});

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

test("imports both keys and creates the native multisig with an external participant", async () => {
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

  const packageJson = await startParticipantSetup(user2Page);
  expect(JSON.parse(packageJson)).toEqual(
    expect.objectContaining({
      type: "native-multisig-participant",
      version: 1,
      address: participant2.pkh,
      publicKey: participant2.publicKey,
      proof: participant2.proof,
    })
  );

  const inviteJson = await createNativeMultisigAsCoordinator(user1Page, {
    name: MULTISIG_NAME,
    ownedPkhs: [participant1.pkh],
    externalPackageJsons: [
      participantPackageJson(participant2.pkh, PARTICIPANT_2_NAME, setup),
    ],
  });
  expect(JSON.parse(inviteJson)).toEqual(
    expect.objectContaining({
      type: "native-multisig-invite",
      version: 1,
      address: setup.address,
      publicKey: setup.publicKey,
      networkName: "shadownet",
      threshold: 2,
    })
  );

  await continueParticipantWithInvite(user2Page, inviteJson);
  await expect(user2Page.getByTestId("generate-participant-fragment")).toBeVisible();
});

test("collects the reveal proof by exchanging a package and fragment", async () => {
  const [participant1] = setup.participants;

  const fragmentJson = await generateParticipantFragment(user2Page);
  expect(JSON.parse(fragmentJson)).toEqual(
    expect.objectContaining({
      type: "native-multisig-proof-fragment",
      version: 1,
      multisigAddress: setup.address,
      participant: setup.participants[1].pkh,
    })
  );

  readyJson = await collectProofAsCoordinator(user1Page, {
    ownedPkhs: [participant1.pkh],
    externalFragmentJsons: [fragmentJson],
  });
  expect(JSON.parse(readyJson)).toEqual(
    expect.objectContaining({
      type: "native-multisig-ready",
      version: 1,
      address: setup.address,
      networkName: "shadownet",
    })
  );
  await finishCoordinatorSetup(user1Page);
  await expect(
    user1Page.getByTestId("account-tile-container").filter({ hasText: MULTISIG_NAME })
  ).toBeVisible({ timeout: 30_000 });

  const drawer = await openAccountDrawer(user1Page, multisigAccount());
  await drawer.getByTestId("popover-cta").click();
  await user1Page.getByTestId("popover-share-ready-json").click();
  const readyModal = user1Page.getByTestId("native-multisig-ready-modal");
  const regeneratedField = readyModal.getByTestId("native-ready-shared-json-value");
  await expect(regeneratedField).toBeVisible({ timeout: 30_000 });
  const regeneratedReadyJson = await regeneratedField.inputValue();
  expect(JSON.parse(regeneratedReadyJson)).toEqual(JSON.parse(readyJson));
  const copiedReadyJson = await clickAndReadClipboard(user1Page, () =>
    readyModal.getByTestId("native-ready-shared-json-copy").click()
  );
  expect(copiedReadyJson).toBe(regeneratedReadyJson);
  await readyModal.getByRole("button", { name: "Close", exact: true }).click();
  readyJson = regeneratedReadyJson;

  await completeParticipantSetup(user2Page, participantMultisigAccount(), readyJson);
  await expect(
    user2Page.getByTestId("account-tile-container").filter({ hasText: PARTICIPANT_MULTISIG_NAME })
  ).toBeVisible({ timeout: 30_000 });
});

test("rejects invalid multisig invites", async () => {
  const invite = JSON.parse(readyJson) as Record<string, unknown>;
  delete invite.proof;
  invite.type = "native-multisig-invite";

  await openNativeMultisigSetupWizard(user2Page);
  await user2Page.getByTestId("setup-role-participant").click();
  await user2Page.getByTestId("participant-share-next").click();
  const input = user2Page.getByTestId("native-invite-input");
  await input.fill("not json");
  await expect(user2Page.getByTestId("native-invite-input-error")).toHaveText(
    "Paste a valid multisig invite JSON"
  );

  await input.fill(JSON.stringify({ ...invite, networkName: "mainnet" }));
  await user2Page.getByTestId("continue-invite-button").click();
  await expect(user2Page.getByTestId("native-invite-input-error")).toHaveText(
    "This invite is for mainnet. Switch to that network first."
  );
  await user2Page
    .getByRole("dialog")
    .getByRole("button", { name: "Close", exact: true })
    .first()
    .click();
});

test("signs an operation externally and rejects invalid shares", async () => {
  const [, participant2] = setup.participants;
  const recipient = derivePkh(16);
  const balanceBefore = await getTezBalance(recipient);

  const drawer = await openAccountDrawer(user1Page, multisigAccount());
  await drawer.getByRole("button", { name: "Send" }).click();
  await user1Page.getByPlaceholder("0.000000").fill("0.1");
  await user1Page.getByPlaceholder("Enter address or contact name").fill(recipient);
  await clickPreviewUntilSignPage(user1Page);
  await clickCreateSigningRequest(user1Page);
  signingRequestJson = await copySigningRequest(user1Page);
  expect(JSON.parse(signingRequestJson)).toEqual(
    expect.objectContaining({
      type: "native-multisig-request",
      version: 1,
      multisigAddress: setup.address,
      networkName: "shadownet",
    })
  );
  const shareSubtitle = user1Page.getByText(
    "Send this JSON to every participant. Each participant returns a signature share JSON.",
    { exact: true }
  );
  await expect(shareSubtitle).toBeVisible();
  const wizardLayout = await user1Page.evaluate(() => {
    const modal = document.querySelector(
      '[data-testid="native-multisig-request-wizard"]'
    ) as HTMLElement;
    const top = document.querySelector(
      '[data-testid="wizard-top-section"]'
    ) as HTMLElement;
    const stepper = document.querySelector('[data-testid="wizard-stepper"]') as HTMLElement;
    const body = document.querySelector('[data-testid="wizard-scroll-body"]') as HTMLElement;
    const firstContent = body.firstElementChild as HTMLElement;
    const style = getComputedStyle(modal);
    return {
      contentWidth:
        modal.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
      topWidth: top.offsetWidth,
      stepperWidth: stepper.offsetWidth,
      contentTopGap:
        firstContent.getBoundingClientRect().top -
        stepper.getBoundingClientRect().bottom,
    };
  });
  expect(Math.abs(wizardLayout.topWidth - wizardLayout.contentWidth)).toBeLessThan(1);
  expect(Math.abs(wizardLayout.stepperWidth - wizardLayout.contentWidth)).toBeLessThan(1);
  expect(wizardLayout.contentTopGap).toBeGreaterThanOrEqual(15);
  await user1Page.evaluate(() => {
    const body = document.querySelector('[data-testid="wizard-scroll-body"]') as HTMLElement;
    body.scrollTop = body.scrollHeight;
  });
  await expect(shareSubtitle).toBeVisible();
  await goToRequestSignatures(user1Page);
  await user1Page.getByTestId("add-signature-share-button").scrollIntoViewIfNeeded();
  const shareInputBox = await user1Page.getByTestId("signature-share-json").boundingBox();
  const addShareBox = await user1Page
    .getByTestId("add-signature-share-button")
    .boundingBox();
  await expect(user1Page.getByTestId("signature-share-json-paste")).not.toBeVisible();
  expect(addShareBox!.y).toBeGreaterThanOrEqual(shareInputBox!.y + shareInputBox!.height);
  expect(Math.abs(addShareBox!.width - shareInputBox!.width)).toBeLessThan(1);
  await user1Page.getByTestId("back-button").click();
  await expect(user1Page.getByTestId("native-request-json-value")).toBeVisible();
  await expect(user1Page.getByTestId("back-button")).toHaveCount(0);
  await user1Page.getByTestId("continue-to-signatures-button").click();
  await expect(user1Page.getByTestId("native-request-signature-count")).toBeVisible();
  await signSelectedLocals(user1Page);

  const shareJson = await signSigningRequestAsExternal(
    user2Page,
    { name: PARTICIPANT_2_NAME, pkh: participant2.pkh },
    signingRequestJson
  );
  const share = JSON.parse(shareJson) as {
    participant: string;
    signature: string;
    requestId: string;
  };
  expect(share.participant).toBe(participant2.pkh);
  expect(share.signature).toMatch(/^BLsig/);
  expect(share.requestId).toBe(JSON.parse(signingRequestJson).requestId);

  const invalidSignature = JSON.stringify({
    type: "native-multisig-signature-share",
    version: 1,
    requestId: share.requestId,
    participant: participant2.pkh,
    signature: "invalid",
  });
  await user1Page.getByTestId("signature-share-json").fill(invalidSignature);
  await expect(user1Page.getByTestId("signature-share-json-error")).toHaveText(
    "The signature share is not a valid BLS signature"
  );

  await user1Page
    .getByTestId("signature-share-json")
    .fill(JSON.stringify({ ...share, participant: setup.address }));
  await user1Page.getByTestId("add-signature-share-button").click();
  await expect(user1Page.getByTestId("signature-share-json-error")).toHaveText(
    "The signature share belongs to an unknown participant"
  );

  await addSignatureShare(user1Page, shareJson);
  await expect(user1Page.getByTestId("native-request-signature-count")).toHaveText(
    "2 of 2 signatures"
  );
  await submitNativeProposal(user1Page);

  await expect
    .poll(() => getTezBalance(recipient), { timeout: 180_000 })
    .toBe(balanceBefore + 100_000);
  await waitForMultisigRevealed(setup.address, setup.publicKey);
});

test("cancels a signing request from the Pending tab and creates a new one", async () => {
  const recipient = derivePkh(17);
  const drawer = await openAccountDrawer(user1Page, multisigAccount());
  await drawer.getByRole("button", { name: "Send" }).click();
  await user1Page.getByPlaceholder("0.000000").fill("0.1");
  await user1Page.getByPlaceholder("Enter address or contact name").fill(recipient);
  await clickPreviewUntilSignPage(user1Page);
  await clickCreateSigningRequest(user1Page);
  const firstRequestId = await user1Page.getByTestId("native-request-id").textContent();
  await user1Page
    .getByRole("dialog")
    .getByRole("button", { name: "Close", exact: true })
    .first()
    .click();

  const firstPending = user1Page.getByTestId(
    `native-multisig-pending-${firstRequestId}`
  );
  await expect(firstPending).toBeVisible({ timeout: 30_000 });
  await expect(
    user1Page.getByTestId(`continue-native-request-${firstRequestId}`)
  ).toBeVisible();
  await user1Page.getByTestId(`cancel-native-request-${firstRequestId}`).click();
  await expect(user1Page.getByTestId("description")).toContainText(
    "This will discard the signing request and any collected signatures."
  );
  await user1Page
    .getByRole("dialog")
    .filter({ has: user1Page.getByTestId("description") })
    .getByRole("button", { name: "Cancel request" })
    .click();
  await expect(firstPending).not.toBeVisible();

  await drawer.getByRole("button", { name: "Send" }).click();
  await user1Page.getByPlaceholder("0.000000").fill("0.1");
  await user1Page.getByPlaceholder("Enter address or contact name").fill(recipient);
  await clickPreviewUntilSignPage(user1Page);
  await clickCreateSigningRequest(user1Page);
  const nextRequestId = await user1Page.getByTestId("native-request-id").textContent();
  expect(nextRequestId).not.toBe(firstRequestId);
  await user1Page
    .getByRole("dialog")
    .getByRole("button", { name: "Close", exact: true })
    .first()
    .click();

  const nextPending = user1Page.getByTestId(`native-multisig-pending-${nextRequestId}`);
  await expect(nextPending).toBeVisible({ timeout: 30_000 });
  await user1Page.getByTestId(`cancel-native-request-${nextRequestId}`).click();
  await user1Page
    .getByRole("dialog")
    .filter({ has: user1Page.getByTestId("description") })
    .getByRole("button", { name: "Cancel request" })
    .click();
  await expect(nextPending).not.toBeVisible();
});

test("rejects invalid operation signing requests", async () => {
  const [participant1] = setup.participants;
  const baseRequest = JSON.parse(signingRequestJson) as Record<string, unknown>;
  delete baseRequest.ready;

  const participantDrawer = await openAccountDrawer(user2Page, participantMultisigAccount());
  const signRequest = participantDrawer.getByTestId("account-drawer-sign-request-button");
  await expect(signRequest).toBeEnabled();
  await signRequest.click();
  await expect(user2Page.getByTestId("native-signing-request-input")).toBeVisible();
  const input = user2Page.getByTestId("native-signing-request-input");
  await input.fill("not json");
  await expect(user2Page.getByTestId("native-signing-request-input-error")).toHaveText(
    "Paste a valid signing request JSON"
  );

  await input.fill(JSON.stringify({ ...baseRequest, networkName: "mainnet" }));
  await user2Page.getByTestId("continue-signing-request-button").click();
  await expect(user2Page.getByTestId("native-signing-request-input-error")).toHaveText(
    "This signing request is for mainnet. Switch to that network first."
  );

  await input.fill(
    JSON.stringify({ ...baseRequest, participants: [participant1.pkh, setup.address] })
  );
  await user2Page.getByTestId("continue-signing-request-button").click();
  await expect(user2Page.getByTestId("native-signing-request-input-error")).toHaveText(
    "No local tz4 account is a participant in this multisig."
  );
  await user2Page
    .getByRole("dialog")
    .getByRole("button", { name: "Close", exact: true })
    .first()
    .click();
});
