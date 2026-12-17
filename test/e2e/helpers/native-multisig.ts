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

export const createNativeMultisig = async (
  page: Page,
  setup: NativeMultisigSetup,
  { name, externalParticipant2 = false }: { name: string; externalParticipant2?: boolean }
) => {
  const [participant1, participant2] = setup.participants;

  await page.goto("/#/home");
  await page.getByRole("button", { name: "Create New Multisig" }).click();
  await page.getByTestId("native-multisig-option").click();
  await page.getByTestId("multisig-account-name").fill(name);
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByTestId("signer-input-0").getByRole("textbox").fill(participant1.pkh);
  await page.getByTestId("signer-input-1").getByRole("textbox").fill(participant2.pkh);
  if (externalParticipant2) {
    await expect(page.getByTestId("signer-public-key-1")).toBeVisible();
    await page.getByTestId("signer-public-key-1").fill(participant2.publicKey);
    await page.getByTestId("signer-proof-1").fill(participant2.proof);
  }

  const review = page.getByRole("button", { name: "Review" });
  await expect(review).toBeEnabled();
  await review.click();
  await page.getByRole("button", { name: "Create Native Multisig" }).click();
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

export const openRevealProofModal = async (page: Page, account: NamedAccount) => {
  const drawer = await openAccountDrawer(page, account);
  await drawer.getByTestId("popover-cta").click();
  await page.getByTestId("popover-collect-reveal-proof").click();
  await expect(page.getByRole("button", { name: "Save reveal proof" })).toBeVisible();
};

export const copyRevealProofRequest = (page: Page) =>
  clickAndReadClipboard(page, () =>
    page.getByTestId("copy-reveal-proof-request").click()
  );

export const generateOwnedRevealProof = async (page: Page, pkh: string) => {
  await page.getByTestId(`generate-proof-${pkh}`).click();
  await page.getByTestId("password").fill(PASSWORD);
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByTestId(`copy-fragment-${pkh}`)).toBeVisible({ timeout: 60_000 });
};

export const pasteExternalRevealProof = async (
  page: Page,
  pkh: string,
  fragment: string
) => {
  await page.getByTestId(`proof-fragment-${pkh}`).fill(fragment);
  await expect(page.getByTestId(`proof-fragment-${pkh}`)).toHaveValue(fragment);
};

export const saveRevealProof = async (page: Page) => {
  const save = page.getByRole("button", { name: "Save reveal proof" });
  await expect(save).toBeEnabled({ timeout: 30_000 });
  await save.click();
  await expect(
    page.getByText("Reveal proof saved. The multisig can now send operations.")
  ).toBeVisible({ timeout: 120_000 });
};

export const signRevealProofAsExternal = async (
  page: Page,
  account: NamedAccount,
  requestJson: string
) => {
  const drawer = await openAccountDrawer(page, account);
  await drawer.getByTestId("popover-cta").click();
  await page.getByText("Sign reveal proof", { exact: true }).click();
  await page.getByTestId("reveal-proof-request").fill(requestJson);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByTestId("password").fill(PASSWORD);
  await page.getByRole("button", { name: "Submit" }).click();
  const fragmentField = page.getByTestId("generated-proof-fragment");
  await expect(fragmentField).toBeVisible({ timeout: 60_000 });
  const fragment = await fragmentField.inputValue();

  const copied = await clickAndReadClipboard(page, () =>
    page.getByTestId("copy-generated-proof-fragment").click()
  );
  expect(copied).toBe(fragment);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Close", exact: true })
    .first()
    .click();

  return copied;
};

export const prepareRevealProofAsOwned = async (
  page: Page,
  setup: NativeMultisigSetup,
  account: NamedAccount
) => {
  await openRevealProofModal(page, account);
  for (const participant of setup.participants) {
    await generateOwnedRevealProof(page, participant.pkh);
  }
  await saveRevealProof(page);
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
  await expect(page.getByTestId("native-request-id")).toBeVisible({ timeout: 180_000 });
};

export const copySigningRequest = (page: Page) =>
  clickAndReadClipboard(page, () =>
    page.getByRole("button", { name: "Copy signing request" }).click()
  );

export const signSigningRequestAsExternal = async (
  page: Page,
  account: NamedAccount,
  requestJson: string
) => {
  const drawer = await openAccountDrawer(page, account);
  await drawer.getByTestId("popover-cta").click();
  await page.getByText("Sign operation request", { exact: true }).click();
  await page.getByTestId("signing-request").fill(requestJson);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByTestId("signing-request-review")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("decoded-signing-operations")).toBeVisible();
  await page.getByTestId("review-signing-request-submit").click();
  await page.getByTestId("password").fill(PASSWORD);
  await page.getByRole("button", { name: "Submit" }).click();
  const shareField = page.getByTestId("generated-signature-share");
  await expect(shareField).toBeVisible({ timeout: 60_000 });
  const share = await shareField.inputValue();

  const copied = await clickAndReadClipboard(page, () =>
    page.getByTestId("copy-generated-signature-share").click()
  );
  expect(copied).toBe(share);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Close", exact: true })
    .first()
    .click();

  return copied;
};

export const signProposalAsOwned = async (page: Page, pkh: string) => {
  await page.getByTestId(`sign-request-${pkh}`).click();
  await page.getByTestId("password").fill(PASSWORD);
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByTestId(`copy-share-${pkh}`)).toBeVisible({ timeout: 60_000 });
};

export const addSignatureShare = async (page: Page, shareJson: string) => {
  await page.getByTestId("import-signature-share").fill(shareJson);
  await page.getByRole("button", { name: "Add signature share" }).click();
  await expect(page.getByTestId("import-signature-share")).toHaveValue("");
};

export const submitNativeProposal = async (page: Page) => {
  const submit = page.getByRole("button", { name: "Submit operation" });
  await expect(submit).toBeEnabled({ timeout: 30_000 });
  await submit.click();
  await expect(page.getByRole("heading", { name: "Operation Submitted" })).toBeVisible({
    timeout: 180_000,
  });
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Close", exact: true })
    .first()
    .click();
  await page.goto("/#/home");
};

export const signNativeProposalInternally = async (
  page: Page,
  setup: NativeMultisigSetup
) => {
  for (const participant of setup.participants) {
    await signProposalAsOwned(page, participant.pkh);
  }
  await submitNativeProposal(page);
};
