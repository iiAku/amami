import { type Page, expect } from "@playwright/test";

import {
  type NamedAccount,
  type NativeMultisigSetup,
  clickCreateSigningRequest,
  clickPreviewUntilSignPage,
  openAccountDrawer,
  signNativeProposalInternally,
} from "./native-multisig";

export const openEarnStakingPanel = async (page: Page, account: NamedAccount) => {
  const drawer = await openAccountDrawer(page, account);
  await drawer.getByTestId("account-card-earn-tab").click();
  await drawer.getByTestId("rewards-section-staking").click();

  return drawer;
};

export const selectAccountFilter = async (page: Page, accountName: string) => {
  await page.getByTestId("account-filter").click();
  await page.getByRole("menuitem", { name: accountName }).click();
};

export const addTezToBatch = async (
  page: Page,
  account: NamedAccount,
  { recipient, amount }: { recipient: string; amount: string }
) => {
  const drawer = await openAccountDrawer(page, account);
  await drawer.getByRole("button", { name: "Send" }).click();
  await page.getByPlaceholder("0.000000").fill(amount);
  await page.getByPlaceholder("Enter address or contact name").fill(recipient);
  await page.getByRole("button", { name: "Insert Into Batch" }).click();
  await expect(page.getByText("Transaction added to batch!")).toBeVisible({
    timeout: 120_000,
  });
  await page.goto("/#/home");
};

export const loadCsvToBatch = async (
  page: Page,
  account: NamedAccount,
  csv: string
) => {
  await page.goto("/#/batch");
  await page.getByRole("button", { name: "Load CSV file" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "sender" }).fill(account.pkh);
  await expect(dialog.getByTestId("real-address-input-sender")).toHaveValue(account.pkh);

  await dialog.locator('input[type="file"]').setInputFiles({
    name: "batch.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  });
  const upload = dialog.getByRole("button", { name: "Upload" });
  await expect(upload).toBeEnabled();
  await upload.click();
  await expect(page.getByText("CSV added to batch!")).toBeVisible({
    timeout: 120_000,
  });
};

export const openBatchSigningRequest = async (
  page: Page,
  setup: NativeMultisigSetup
) => {
  await page.goto("/#/batch");
  const batch = page.getByTestId(`batch-table-${setup.address}`);
  await expect(batch).toBeVisible({ timeout: 60_000 });
  await batch.getByRole("button", { name: "Review Batch Request" }).click();
  const create = page.getByRole("button", { name: "Create batch signing request" });
  await expect(create).toBeEnabled({ timeout: 180_000 });
  await create.click();
  await expect(page.getByTestId("native-request-id")).toBeVisible({
    timeout: 180_000,
  });
};

export const sendTezFromMultisigInternally = async (
  page: Page,
  setup: NativeMultisigSetup,
  account: NamedAccount,
  { recipient, amount }: { recipient: string; amount: string }
) => {
  const drawer = await openAccountDrawer(page, account);
  await drawer.getByRole("button", { name: "Send" }).click();
  await page.getByPlaceholder("0.000000").fill(amount);
  await page.getByPlaceholder("Enter address or contact name").fill(recipient);
  await clickPreviewUntilSignPage(page);
  await clickCreateSigningRequest(page);
  await signNativeProposalInternally(page, setup);
};

export const delegateMultisigInternally = async (
  page: Page,
  setup: NativeMultisigSetup,
  account: NamedAccount,
  baker: string
) => {
  const drawer = await openAccountDrawer(page, account);
  await drawer.getByRole("button", { name: "Delegate" }).click();
  await page.getByRole("button", { name: /Continue|I understand/ }).click();
  const bakerField = page.getByTestId("address-autocomplete-baker");
  const clearBaker = bakerField.getByTestId("clear-selected-button");
  if (await clearBaker.isVisible()) {
    await clearBaker.click();
  }
  await bakerField.getByRole("textbox").fill(baker);
  await clickPreviewUntilSignPage(page);
  await clickCreateSigningRequest(page);
  await signNativeProposalInternally(page, setup);
};

export const endMultisigDelegationInternally = async (
  page: Page,
  setup: NativeMultisigSetup,
  account: NamedAccount
) => {
  const drawer = await openAccountDrawer(page, account);
  await drawer.getByTestId("account-card-earn-tab").click();
  await drawer.getByTestId("end-delegation-button").click();
  await clickPreviewUntilSignPage(page);
  await clickCreateSigningRequest(page);
  await signNativeProposalInternally(page, setup);
};

export const stakeMultisigInternally = async (
  page: Page,
  setup: NativeMultisigSetup,
  account: NamedAccount,
  amount: string
) => {
  const drawer = await openEarnStakingPanel(page, account);
  const stakeButton = drawer.getByRole("button", { name: "Stake", exact: true });
  await expect(stakeButton).toBeEnabled({ timeout: 120_000 });
  await stakeButton.click();
  await page.locator('label:has([type="checkbox"]) span[aria-hidden="true"]').click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByPlaceholder("0.000000").fill(amount);
  await clickPreviewUntilSignPage(page);
  await clickCreateSigningRequest(page);
  await signNativeProposalInternally(page, setup);
};

export const unstakeMultisigInternally = async (
  page: Page,
  setup: NativeMultisigSetup,
  account: NamedAccount,
  amount: string
) => {
  const drawer = await openEarnStakingPanel(page, account);
  const unstakeButton = drawer.getByRole("button", { name: "Unstake" });
  await expect(unstakeButton).toBeEnabled({ timeout: 120_000 });
  await unstakeButton.click();
  await page.getByRole("button", { name: "I understand" }).click();
  await page.getByPlaceholder("0.000000").fill(amount);
  await clickPreviewUntilSignPage(page);
  await clickCreateSigningRequest(page);
  await signNativeProposalInternally(page, setup);
};


