import { type Browser, type BrowserContext, type Page, expect } from "@playwright/test";
import { InMemorySigner } from "@taquito/signer";

import { SHADOWNET_RPC } from "./chain";
import { PASSWORD, openOnboarding, submitMasterPassword } from "./onboarding";
import { SEED } from "./wallet";

export const APP_URL = "http://127.0.0.1:3100";

export type BlsParticipant = {
  secretKey: string;
  publicKey: string;
  pkh: string;
  proof: string;
};

export type NamedAccount = { name: string; pkh: string };

export type NativeMultisigSetup = {
  participants: [BlsParticipant, BlsParticipant];
  address: string;
  publicKey: string;
};

export const hasNativeMultisigConfig = () =>
  Boolean(
    SEED &&
      process.env.E2E_NATIVE_MULTISIG_KEY_1 &&
      process.env.E2E_NATIVE_MULTISIG_KEY_2
  );

const deriveParticipant = async (secretKey: string): Promise<BlsParticipant> => {
  const signer = new InMemorySigner(secretKey);
  const proof = await signer.provePossession();

  return {
    secretKey,
    publicKey: await signer.publicKey(),
    pkh: await signer.publicKeyHash(),
    proof: proof.prefixSig,
  };
};

let setupPromise: Promise<NativeMultisigSetup> | undefined;

export const getNativeMultisigSetup = () => {
  setupPromise ??= (async () => {
    const [key1, key2] = [
      process.env.E2E_NATIVE_MULTISIG_KEY_1,
      process.env.E2E_NATIVE_MULTISIG_KEY_2,
    ];
    if (!key1 || !key2) {
      throw new Error("Missing native multisig BLS keys in .env");
    }

    const participant1 = await deriveParticipant(key1);
    const participant2 = await deriveParticipant(key2);
    const response = await fetch(`${SHADOWNET_RPC}/bls/aggregate_public_keys`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(
        [participant1, participant2].map(({ publicKey, proof }) => ({
          public_key: publicKey,
          proof,
        }))
      ),
    });
    if (!response.ok) {
      throw new Error(`Could not aggregate multisig public keys: ${response.status}`);
    }
    const aggregate: { public_key: string; public_key_hash: string } | null =
      await response.json();
    if (!aggregate) {
      throw new Error("The node could not aggregate the multisig public keys");
    }

    return {
      participants: [participant1, participant2],
      address: aggregate.public_key_hash,
      publicKey: aggregate.public_key,
    };
  })();

  return setupPromise;
};

export const createWalletContext = async (
  browser: Browser
): Promise<{ context: BrowserContext; page: Page }> => {
  const context = await browser.newContext({
    baseURL: APP_URL,
    viewport: { width: 1280, height: 900 },
  });
  await context.grantPermissions(["clipboard-read", "clipboard-write"], {
    origin: APP_URL,
  });

  return { context, page: await context.newPage() };
};

const readClipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

export const clickAndReadClipboard = async (page: Page, click: () => Promise<void>) => {
  await page
    .evaluate(() => navigator.clipboard.writeText(""))
    .catch(() => undefined);
  await click();
  await expect
    .poll(() => readClipboard(page), { timeout: 15_000 })
    .not.toBe("");
  const copied = await readClipboard(page);
  if (!copied) {
    throw new Error("The clipboard is still empty");
  }

  return copied;
};

const copyFrom = (page: Page, testId: string) =>
  clickAndReadClipboard(page, () => page.getByTestId(testId).click());

const clickAndPaste = async (page: Page, testId: string, value: string) => {
  await page.evaluate(text => navigator.clipboard.writeText(text), value);
  await page.getByTestId(`${testId}-paste`).click();
  await expect(page.getByTestId(testId)).toHaveValue(value);
};

const submitPassword = async (page: Page) => {
  await page.getByTestId("password").fill(PASSWORD);
  await page.getByRole("button", { name: "Submit" }).click();
};

const closeDialog = async (page: Page) => {
  const close = page
    .getByRole("dialog")
    .getByRole("button", { name: "Close", exact: true })
    .first();
  if (await close.isVisible()) {
    await close.click();
  }
};

export const importBlsAccount = async (
  page: Page,
  {
    secretKey,
    name,
    additional = false,
  }: { secretKey: string; name: string; additional?: boolean }
) => {
  if (additional) {
    await page.goto("/#/home");
    await page.getByRole("button", { name: "Add Account" }).click();
  } else {
    await openOnboarding(page);
  }

  await page.getByRole("button", { name: "I already have a wallet" }).click();
  await page.getByRole("button", { name: "Import with Secret Key" }).click();
  await page.getByTestId("secret-key").fill(secretKey);
  await expect(page.getByTestId("tz4-import-notice")).toBeVisible();
  await page.getByTestId("restore-continue-button").click();
  await page.getByTestId("name").fill(name);
  await page.getByRole("button", { name: "Continue" }).click();

  if (additional) {
    await page.getByTestId("password").fill(PASSWORD);
    await page.getByRole("button", { name: "Submit" }).click();
  } else {
    await submitMasterPassword(page);
  }

  await expect(
    page.getByTestId("account-tile-container").filter({ hasText: name })
  ).toBeVisible({ timeout: 30_000 });
};

export const openAccountDrawer = async (
  page: Page,
  { name, pkh }: { name: string; pkh: string }
) => {
  await page.goto("/#/home");
  await page.getByTestId("account-tile-container").filter({ hasText: name }).click();
  const drawer = page.getByTestId(`account-card-${pkh}`);
  await expect(drawer).toBeVisible();

  return drawer;
};

export const openNativeMultisigSetupWizard = async (page: Page) => {
  await page.goto("/#/home");
  await page.getByRole("button", { name: "Create New Multisig" }).click();
  await page.getByTestId("native-multisig-option").click();
  await expect(page.getByTestId("native-multisig-role-chooser")).toBeVisible();
};

export const participantPackageJson = (pkh: string, label: string, setup: NativeMultisigSetup) => {
  const participant = [...setup.participants].find(item => item.pkh === pkh);
  if (!participant) {
    throw new Error(`Unknown participant ${pkh}`);
  }
  return JSON.stringify(
    {
      type: "native-multisig-participant",
      version: 1,
      address: participant.pkh,
      publicKey: participant.publicKey,
      proof: participant.proof,
      label,
    },
    null,
    2
  );
};

export const startParticipantSetup = async (page: Page) => {
  await openNativeMultisigSetupWizard(page);
  await page.getByTestId("setup-role-participant").click();
  await expect(page.getByTestId("native-participant-json-value")).toBeVisible();
  const packageJson = await copyFrom(page, "native-participant-json-copy");
  expect(packageJson).toContain('"type": "native-multisig-participant"');
  return packageJson;
};

export const continueParticipantWithInvite = async (page: Page, inviteJson: string) => {
  await page.getByTestId("participant-share-next").click();
  await clickAndPaste(page, "native-invite-input", inviteJson);
  await page.getByTestId("continue-invite-button").click();
  await expect(page.getByTestId("add-invited-multisig")).toBeVisible({ timeout: 30_000 });
  await page.getByTestId("add-invited-multisig").click();
  await expect(
    page.getByTestId("generate-participant-fragment").or(page.getByTestId("no-local-participant-error"))
  ).toBeVisible({ timeout: 30_000 });
};

export const generateParticipantFragment = async (page: Page) => {
  await page.getByTestId("generate-participant-fragment").click();
  await submitPassword(page);
  const field = page.getByTestId("native-proof-fragment-json-value");
  await expect(field).toBeVisible({ timeout: 60_000 });
  const fragmentJson = await field.inputValue();
  const copied = await copyFrom(page, "native-proof-fragment-json-copy");
  expect(copied).toBe(fragmentJson);
  await page.getByTestId("participant-fragment-continue").click();
  await expect(page.getByTestId("native-ready-input")).toBeVisible();
  await page.getByTestId("participant-complete-later").click();
  await expect(page.getByTestId("native-multisig-setup-wizard")).not.toBeVisible();
  return fragmentJson;
};

export const completeParticipantSetup = async (
  page: Page,
  account: NamedAccount,
  readyJson: string
) => {
  const drawer = await openAccountDrawer(page, account);
  await drawer.getByTestId("popover-cta").click();
  await page.getByTestId("popover-continue-setup").click();
  await expect(page.getByTestId("native-ready-input")).toBeVisible({ timeout: 30_000 });
  await clickAndPaste(page, "native-ready-input", readyJson);
  await page.getByTestId("save-ready-button").click();
  await expect(page.getByText("The multisig is ready in your Amami")).toBeVisible({
    timeout: 60_000,
  });
  await page.getByTestId("finish-participant-setup").click();
};

export const createNativeMultisigAsCoordinator = async (
  page: Page,
  {
    name,
    ownedPkhs,
    externalPackageJsons = [],
  }: {
    name: string;
    ownedPkhs: string[];
    externalPackageJsons?: string[];
  }
) => {
  await openNativeMultisigSetupWizard(page);
  await page.getByTestId("setup-role-coordinator").click();

  for (const pkh of ownedPkhs) {
    const checkbox = page.getByTestId(`owned-participant-${pkh}`);
    await checkbox.dispatchEvent("click");
    await expect(checkbox).toBeChecked();
  }
  for (const packageJson of externalPackageJsons) {
    await clickAndPaste(page, "participant-package-json", packageJson);
    await page.getByTestId("add-participant-button").click();
  }

  const review = page.getByTestId("review-multisig-button");
  await expect(review).toBeEnabled();
  await review.click();
  await expect(page.getByTestId("native-multisig-name")).toBeVisible({ timeout: 30_000 });
  await page.getByTestId("native-multisig-name").fill(name);
  await page.getByTestId("create-native-multisig-button").click();

  const inviteField = page.getByTestId("native-invite-json-value");
  await expect(inviteField).toBeVisible({ timeout: 30_000 });
  const inviteJson = await inviteField.inputValue();
  const copied = await copyFrom(page, "native-invite-json-copy");
  expect(copied).toBe(inviteJson);
  return inviteJson;
};

export const generateOwnedProofFragment = async (page: Page, pkh: string) => {
  await page.getByTestId(`generate-proof-fragment-${pkh}`).click();
  await submitPassword(page);
  await expect(page.getByTestId(`proof-fragment-row-${pkh}`)).toContainText(
    "Generated locally",
    { timeout: 60_000 }
  );
};

export const addExternalProofFragment = async (page: Page, fragmentJson: string) => {
  await clickAndPaste(page, "proof-fragment-json", fragmentJson);
  await page.getByTestId("add-proof-fragment-button").click();
  await expect(page.getByTestId("proof-fragment-json")).toHaveValue("");
};

export const collectProofAsCoordinator = async (
  page: Page,
  {
    ownedPkhs,
    externalFragmentJsons = [],
  }: { ownedPkhs: string[]; externalFragmentJsons?: string[] }
) => {
  await page.getByTestId("invite-done-button").click();
  await expect(page.getByTestId("proof-fragment-json")).toBeVisible({ timeout: 30_000 });
  for (const pkh of ownedPkhs) {
    await generateOwnedProofFragment(page, pkh);
  }
  for (const fragmentJson of externalFragmentJsons) {
    await addExternalProofFragment(page, fragmentJson);
  }
  await page.getByTestId("aggregate-proof-button").click();
  const readyField = page.getByTestId("native-ready-json-value");
  await expect(readyField).toBeVisible({ timeout: 120_000 });
  const readyJson = await readyField.inputValue();
  const copied = await copyFrom(page, "native-ready-json-copy");
  expect(copied).toBe(readyJson);
  return readyJson;
};

export const finishCoordinatorSetup = async (page: Page) => {
  await page.getByTestId("finish-coordinator-setup").click();
  await expect(page.getByTestId("native-multisig-setup-wizard")).not.toBeVisible();
};

export const createNativeMultisig = async (
  page: Page,
  setup: NativeMultisigSetup,
  { name }: { name: string }
) => {
  await createNativeMultisigAsCoordinator(page, {
    name,
    ownedPkhs: setup.participants.map(participant => participant.pkh),
  });
  await collectProofAsCoordinator(page, {
    ownedPkhs: setup.participants.map(participant => participant.pkh),
  });
  await finishCoordinatorSetup(page);
  await expect(
    page.getByTestId("account-tile-container").filter({ hasText: name })
  ).toBeVisible({ timeout: 30_000 });
};

export const openPublicInfo = async (page: Page, account: NamedAccount) => {
  const drawer = await openAccountDrawer(page, account);
  await drawer.getByTestId("popover-cta").click();
  await page.getByText("Public info", { exact: true }).click();
  await expect(
    page.getByTestId("multisig-public-key").or(page.getByTestId("account-public-key"))
  ).toBeVisible({ timeout: 10_000 });
};

export const clickPreviewUntilSignPage = async (page: Page) => {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const preview = page.getByRole("button", { name: "Preview" });
    await expect(preview).toBeEnabled({ timeout: 30_000 });
    await preview.click();
    try {
      await expect(page.getByRole("button", { name: "Create signing request" })).toBeVisible({
        timeout: 60_000,
      });
      return;
    } catch (error) {
      if (attempt === 1) {
        throw error;
      }
    }
  }
};

export const clickCreateSigningRequest = async (page: Page) => {
  const create = page.getByRole("button", { name: "Create signing request" });
  await expect(create).toBeEnabled({ timeout: 120_000 });
  await create.click();
  await expect(page.getByTestId("native-request-json-value")).toBeVisible({
    timeout: 180_000,
  });
};

export const copySigningRequest = (page: Page) => copyFrom(page, "native-request-json-copy");

export const signSigningRequestAsExternal = async (
  page: Page,
  account: NamedAccount,
  requestJson: string
) => {
  const drawer = await openAccountDrawer(page, account);
  await drawer.getByTestId("popover-cta").click();
  await page.getByTestId("popover-sign-multisig-request").click();
  await expect(page.getByTestId("native-signing-request-input")).toBeVisible({
    timeout: 30_000,
  });
  await clickAndPaste(page, "native-signing-request-input", requestJson);
  await page.getByTestId("continue-signing-request-button").click();
  await expect(page.getByTestId("signing-request-review")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("decoded-signing-operations")).toBeVisible();
  await page.getByTestId("sign-native-request-button").click();
  await submitPassword(page);
  const shareField = page.getByTestId("native-signature-share-json-value");
  await expect(shareField).toBeVisible({ timeout: 60_000 });
  const shareJson = await shareField.inputValue();
  const copied = await copyFrom(page, "native-signature-share-json-copy");
  expect(copied).toBe(shareJson);
  await page.getByTestId("finish-signing-request").click();
  return shareJson;
};

export const addSignatureShare = async (page: Page, shareJson: string) => {
  await clickAndPaste(page, "signature-share-json", shareJson);
  await page.getByTestId("add-signature-share-button").click();
  await expect(page.getByTestId("signature-share-json")).toHaveValue("");
};

export const goToRequestSignatures = async (page: Page) => {
  await page.getByTestId("continue-to-signatures-button").click();
  await expect(page.getByTestId("native-request-signature-count")).toBeVisible({
    timeout: 30_000,
  });
};

export const signSelectedLocals = async (page: Page) => {
  await page.getByTestId("sign-selected-participants-button").click();
  await submitPassword(page);
  await expect(page.getByTestId("sign-selected-participants-button")).toBeDisabled({
    timeout: 60_000,
  });
};

export const submitNativeProposal = async (page: Page) => {
  const submit = page.getByTestId("submit-native-request-button");
  await expect(submit).toBeEnabled({ timeout: 30_000 });
  await submit.click();
  await expect(page.getByRole("heading", { name: "Operation Submitted" })).toBeVisible({
    timeout: 180_000,
  });
  await closeDialog(page);
  await page.goto("/#/home");
};

export const signNativeProposalInternally = async (
  page: Page,
  _setup?: NativeMultisigSetup
) => {
  if (await page.getByTestId("continue-to-signatures-button").isVisible()) {
    await goToRequestSignatures(page);
  } else {
    await expect(page.getByTestId("native-request-signature-count")).toBeVisible({
      timeout: 60_000,
    });
  }
  await signSelectedLocals(page);
  await submitNativeProposal(page);
};
