import { type Browser, type Page, expect, test } from "@playwright/test";
import { LocalForger } from "@taquito/local-forging";
import { OpKind, type OperationContents } from "@taquito/rpc";

import { selectNetwork } from "../../helpers/app";
import { SHADOWNET_RPC } from "../../helpers/chain";
import {
  type NativeMultisigSetup,
  createWalletContext,
  getNativeMultisigSetup,
  hasNativeMultisigConfig,
  importBlsAccount,
  openAccountDrawer,
  openNativeMultisigSetupWizard,
} from "../../helpers/native-multisig";
import { PASSWORD } from "../../helpers/onboarding";

test.skip(
  !hasNativeMultisigConfig(),
  "requires E2E wallet seed and native multisig BLS keys"
);

const PARTICIPANT_NAME = "Validation Participant";
const MULTISIG_NAME = "Native Multisig";

const withPage = async (
  browser: Browser,
  run: (page: Page) => Promise<void>
) => {
  const { context, page } = await createWalletContext(browser);
  try {
    await run(page);
  } finally {
    await context.close();
  }
};

const getShadownetChainId = async (): Promise<string> => {
  const response = await fetch(`${SHADOWNET_RPC}/chains/main/chain_id`);
  if (!response.ok) {
    throw new Error(`Could not read Shadownet chain ID: ${response.status}`);
  }
  return (await response.json()) as string;
};

const getShadownetBranch = async (): Promise<string> => {
  const response = await fetch(`${SHADOWNET_RPC}/chains/main/blocks/head/header`);
  if (!response.ok) {
    throw new Error(`Could not read Shadownet head header: ${response.status}`);
  }
  const header = (await response.json()) as { hash: string };
  return header.hash;
};

const buildInvite = (
  setup: NativeMultisigSetup,
  chainId: string,
  overrides: Record<string, unknown> = {}
) => ({
  type: "native-multisig-invite",
  version: 1,
  address: setup.address,
  publicKey: setup.publicKey,
  participants: setup.participants.map((participant, index) => ({
    address: participant.pkh,
    publicKey: participant.publicKey,
    proof: participant.proof,
    label: `Participant ${index + 1}`,
  })),
  threshold: 2,
  networkName: "shadownet",
  chainId,
  label: "Validation Multisig",
  ...overrides,
});

const bootstrapParticipant = async (
  page: Page,
  setup: NativeMultisigSetup
) => {
  await importBlsAccount(page, {
    secretKey: setup.participants[0].secretKey,
    name: PARTICIPANT_NAME,
  });
  await selectNetwork(page, "shadownet");
};

const startParticipantInvite = async (page: Page, invite: unknown) => {
  await openNativeMultisigSetupWizard(page);
  await page.getByTestId("setup-role-participant").click();
  await page.getByTestId("participant-share-next").click();
  await page.getByTestId("native-invite-input").fill(JSON.stringify(invite));
  await page.getByTestId("continue-invite-button").click();
};

const addValidInvite = async (
  page: Page,
  setup: NativeMultisigSetup,
  chainId: string
) => {
  await startParticipantInvite(page, buildInvite(setup, chainId));
  await expect(page.getByTestId("add-invited-multisig")).toBeVisible({
    timeout: 15_000,
  });
  await page.getByTestId("add-invited-multisig").click();
  await expect(page.getByTestId("generate-participant-fragment")).toBeVisible({
    timeout: 15_000,
  });
};

const closeWizard = async (page: Page) => {
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Close", exact: true })
    .first()
    .click();
  await expect(page.getByTestId("native-multisig-setup-wizard")).toHaveCount(0);
};

const openAccountMenuAction = async (
  page: Page,
  setup: NativeMultisigSetup,
  actionTestId: string
) => {
  const drawer = await openAccountDrawer(page, {
    name: MULTISIG_NAME,
    pkh: setup.address,
  });
  await drawer.getByTestId("popover-cta").click();
  await page.getByTestId(actionTestId).click();
};

const submitWizardPassword = async (page: Page) => {
  await page.getByTestId("password").fill(PASSWORD);
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByTestId("native-proof-fragment-json-value")).toBeVisible({
    timeout: 30_000,
  });
};

const forgeTezOperation = async (
  source: string,
  destination: string
): Promise<{ branch: string; unsignedBytes: string }> => {
  const branch = await getShadownetBranch();
  const unsignedBytes = await new LocalForger().forge({
    branch,
    contents: [
      {
        kind: OpKind.TRANSACTION,
        source,
        fee: "1420",
        counter: "1",
        gas_limit: "1000",
        storage_limit: "0",
        amount: "1000",
        destination,
      },
    ],
  });
  return { branch, unsignedBytes };
};

const forgeOriginationOperation = async (
  source: string
): Promise<{ branch: string; unsignedBytes: string }> => {
  const branch = await getShadownetBranch();
  const operation = {
    kind: OpKind.ORIGINATION,
    source,
    fee: "1420",
    counter: "1",
    gas_limit: "1000",
    storage_limit: "60000",
    balance: "0",
    script: {
      code: [
        { prim: "parameter", args: [{ prim: "unit" }] },
        { prim: "storage", args: [{ prim: "unit" }] },
        {
          prim: "code",
          args: [
            [
              { prim: "CDR" },
              { prim: "NIL", args: [{ prim: "operation" }] },
              { prim: "PAIR" },
            ],
          ],
        },
      ],
      storage: { prim: "Unit" },
    },
  } as OperationContents;
  const unsignedBytes = await new LocalForger().forge({
    branch,
    contents: [operation],
  });
  return { branch, unsignedBytes };
};

const buildSigningRequest = ({
  setup,
  chainId,
  branch,
  unsignedBytes,
  participants,
  operations,
}: {
  setup: NativeMultisigSetup;
  chainId: string;
  branch: string;
  unsignedBytes: string;
  participants: string[];
  operations: unknown[];
}) => ({
  type: "native-multisig-request",
  version: 1,
  requestId: "request-validation-1",
  multisigAddress: setup.address,
  multisigPublicKey: setup.publicKey,
  participants,
  operations,
  estimates: [{ storageLimit: 0, gasLimit: 1000, fee: 1420 }],
  unsignedBytes,
  watermarkedBytes: `03${unsignedBytes}`,
  branch,
  counter: 1,
  protocol: "ProtoValidation",
  networkName: "shadownet",
  chainId,
  createdAt: Date.now() - 60_000,
  expiresAt: Date.now() + 3_600_000,
});

test("rejects an invite whose participants do not aggregate to its group key", async ({
  browser,
}) => {
  const setup = await getNativeMultisigSetup();
  const chainId = await getShadownetChainId();

  await withPage(browser, async page => {
    await bootstrapParticipant(page, setup);
    const tamperedInvite = buildInvite(setup, chainId, {
      address: setup.participants[0].pkh,
      publicKey: setup.participants[0].publicKey,
      label: "Tampered Multisig",
    });

    await startParticipantInvite(page, tamperedInvite);

    await expect(page.getByTestId("native-invite-input-error")).toContainText(
      /does not match.*participants|aggregate/i,
      { timeout: 5_000 }
    );
    await expect(page.getByTestId("add-invited-multisig")).toHaveCount(0);
  });
});

test("keeps the participant fragment when setup is closed and reopened", async ({
  browser,
}) => {
  const setup = await getNativeMultisigSetup();
  const chainId = await getShadownetChainId();

  await withPage(browser, async page => {
    await bootstrapParticipant(page, setup);
    await addValidInvite(page, setup, chainId);

    await page.getByTestId("generate-participant-fragment").click();
    await submitWizardPassword(page);
    const fragmentField = page.getByTestId("native-proof-fragment-json-value");
    const fragmentJson = await fragmentField.inputValue();

    await closeWizard(page);
    await openAccountMenuAction(page, setup, "popover-continue-setup");

    await expect(page.getByTestId("native-proof-fragment-json-value")).toHaveValue(
      fragmentJson,
      { timeout: 5_000 }
    );
    await expect(page.getByTestId("participant-fragment-continue")).toBeVisible();
  });
});

test("requires a fragment for every local participant and shows the selected fragment", async ({
  browser,
}) => {
  const setup = await getNativeMultisigSetup();
  const chainId = await getShadownetChainId();
  const [firstParticipant, secondParticipant] = setup.participants;

  await withPage(browser, async page => {
    await bootstrapParticipant(page, setup);
    await importBlsAccount(page, {
      secretKey: secondParticipant.secretKey,
      name: "Validation Participant 2",
      additional: true,
    });
    await addValidInvite(page, setup, chainId);

    await page.getByTestId("generate-participant-fragment").click();
    await submitWizardPassword(page);
    const fragmentField = page.getByTestId("native-proof-fragment-json-value");
    expect(JSON.parse(await fragmentField.inputValue()).participant).toBe(
      firstParticipant.pkh
    );
    await expect(page.getByTestId("participant-fragment-progress")).toContainText(
      "1 of 2 local participant fragments generated"
    );
    await expect(page.getByTestId("participant-fragment-continue")).toBeDisabled();
    await expect(
      page
        .getByTestId("participant-fragment-account-select")
        .getByTestId(`selected-address-tile-${firstParticipant.pkh}`)
    ).toBeVisible();

    const select = page.getByTestId("participant-fragment-account-select");
    await select.getByTestId(`selected-address-tile-${firstParticipant.pkh}`).click();
    await page.getByTestId(`suggestion-${secondParticipant.pkh}`).click();
    await expect(page.getByTestId("native-proof-fragment-json-value")).toHaveCount(0);
    await page.getByTestId("generate-participant-fragment").click();
    await submitWizardPassword(page);
    expect(JSON.parse(await fragmentField.inputValue()).participant).toBe(
      secondParticipant.pkh
    );
    await expect(page.getByTestId("participant-fragment-progress")).toContainText(
      "2 of 2 local participant fragments generated"
    );
    await expect(page.getByTestId("participant-fragment-continue")).toBeEnabled();

    await select.getByTestId(`selected-address-tile-${secondParticipant.pkh}`).click();
    await page.getByTestId(`suggestion-${firstParticipant.pkh}`).click();
    expect(JSON.parse(await fragmentField.inputValue()).participant).toBe(
      firstParticipant.pkh
    );
    await expect(page.getByTestId("participant-fragment-continue")).toBeEnabled();
  });
});

test("rejects resuming a saved setup on a different selected network", async ({
  browser,
}) => {
  const setup = await getNativeMultisigSetup();
  const chainId = await getShadownetChainId();

  await withPage(browser, async page => {
    await bootstrapParticipant(page, setup);
    await addValidInvite(page, setup, chainId);
    await closeWizard(page);

    await selectNetwork(page, "mainnet");
    await openAccountMenuAction(page, setup, "popover-continue-setup");

    await expect(page.getByTestId("native-multisig-network-error")).toContainText(
      /shadownet/i,
      { timeout: 5_000 }
    );
  });
});

test("rejects signing requests whose participants differ from the local multisig", async ({
  browser,
}) => {
  const setup = await getNativeMultisigSetup();
  const chainId = await getShadownetChainId();

  await withPage(browser, async page => {
    await bootstrapParticipant(page, setup);
    await addValidInvite(page, setup, chainId);
    await closeWizard(page);

    const { branch, unsignedBytes } = await forgeTezOperation(
      setup.address,
      setup.participants[0].pkh
    );
    const request = buildSigningRequest({
      setup,
      chainId,
      branch,
      unsignedBytes,
      participants: [setup.participants[0].pkh, setup.address],
      operations: [
        {
          type: "tez",
          recipient: { type: "implicit", pkh: setup.participants[0].pkh },
          amount: "1000",
        },
      ],
    });

    await openAccountMenuAction(page, setup, "popover-sign-multisig-request");
    await page.getByTestId("native-signing-request-input").fill(JSON.stringify(request));
    await page.getByTestId("continue-signing-request-button").click();

    await expect(page.getByTestId("native-signing-request-input-error")).toContainText(
      /does not match.*local multisig|participants/i,
      { timeout: 5_000 }
    );
    await expect(page.getByTestId("signing-request-review")).toHaveCount(0);
  });
});

test("rejects signing requests that contain a contract origination", async ({
  browser,
}) => {
  const setup = await getNativeMultisigSetup();
  const chainId = await getShadownetChainId();

  await withPage(browser, async page => {
    await bootstrapParticipant(page, setup);
    await addValidInvite(page, setup, chainId);
    await closeWizard(page);

    const { branch, unsignedBytes } = await forgeOriginationOperation(
      setup.address
    );
    const request = buildSigningRequest({
      setup,
      chainId,
      branch,
      unsignedBytes,
      participants: setup.participants.map(participant => participant.pkh),
      operations: [
        {
          type: "contract_origination",
          sender: { type: "implicit", pkh: setup.address },
          code: [],
          storage: {},
        },
      ],
    });

    await openAccountMenuAction(page, setup, "popover-sign-multisig-request");
    await page.getByTestId("native-signing-request-input").fill(JSON.stringify(request));
    await page.getByTestId("continue-signing-request-button").click();

    await expect(page.getByTestId("native-signing-request-input-error")).toContainText(
      /origination/i,
      { timeout: 5_000 }
    );
    await expect(page.getByTestId("signing-request-review")).toHaveCount(0);
  });
});


test("rejects resuming a saved setup when the RPC chain changed", async ({
  browser,
}) => {
  const setup = await getNativeMultisigSetup();
  const chainId = await getShadownetChainId();

  await withPage(browser, async page => {
    await bootstrapParticipant(page, setup);
    await addValidInvite(page, setup, chainId);
    await closeWizard(page);

    await page.route("**/chains/main/chain_id", route =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify("WrongChain"),
      })
    );
    await openAccountMenuAction(page, setup, "popover-continue-setup");

    await expect(page.getByTestId("native-multisig-network-error")).toContainText(
      /chain|network/i,
      { timeout: 5_000 }
    );
    await expect(page.getByTestId("native-multisig-setup-wizard")).toHaveCount(0);
  });
});
