import { expect } from "@playwright/test";
import { InMemorySigner } from "@taquito/signer";
import { TezosToolkit } from "@taquito/taquito";

import { SHADOWNET_RPC, readChainFixtures } from "./chain";
import { transferFA12, transferFA2 } from "./token";
import { TZKT_API } from "./tzkt";
import { SEED, derivePkh } from "./wallet";

const MIN_MULTISIG_BALANCE_MUTEZ = 20_000_000;
const TOKEN_TOP_UP_AMOUNT = "10";
const TOKEN_MIN_BALANCE = 10;

const getSeedToolkit = (fromIndex = 0) => {
  const tezos = new TezosToolkit(SHADOWNET_RPC);
  tezos.setSignerProvider(
    InMemorySigner.fromMnemonic({
      mnemonic: SEED,
      curve: "ed25519",
      derivationPath: `44'/1729'/${fromIndex}'/0'`,
    })
  );

  return tezos;
};

export const getTezBalance = async (pkh: string): Promise<number> => {
  const response = await fetch(`${TZKT_API}/v1/accounts/${pkh}`);
  if (!response.ok) {
    return 0;
  }
  const account = await response.json();

  return Number(account.balance ?? 0);
};

export const getTokenBalanceRaw = async (
  pkh: string,
  contract: string,
  tokenId: string
): Promise<number> => {
  const response = await fetch(
    `${TZKT_API}/v1/tokens/balances?account=${pkh}&token.contract=${contract}` +
      `&token.tokenId=${tokenId}`
  );
  if (!response.ok) {
    return 0;
  }
  const balances = await response.json();

  return Number(balances[0]?.balance ?? 0);
};

export const transferTezFromSeed = async ({
  to,
  amountMutez,
  fromIndex = 0,
}: {
  to: string;
  amountMutez: number;
  fromIndex?: number;
}) => {
  const operation = await getSeedToolkit(fromIndex).contract.transfer({
    to,
    amount: amountMutez / 1_000_000,
  });
  await operation.confirmation(1);
};

export const fundNativeMultisig = async (
  address: string,
  targetMutez = MIN_MULTISIG_BALANCE_MUTEZ
) => {
  const balance = await getTezBalance(address);
  if (balance >= targetMutez) {
    return;
  }

  await transferTezFromSeed({ to: address, amountMutez: targetMutez - balance });
  await expect
    .poll(() => getTezBalance(address), { timeout: 120_000 })
    .toBeGreaterThanOrEqual(targetMutez);
};

const findSeedIndex = (pkh: string) => {
  for (let index = 0; index <= 20; index += 1) {
    if (derivePkh(index) === pkh) {
      return index;
    }
  }

  return undefined;
};

const ensureNftAt = async (address: string, contract: string) => {
  if ((await getTokenBalanceRaw(address, contract, "1")) > 0) {
    return;
  }

  const response = await fetch(
    `${TZKT_API}/v1/tokens/balances?token.contract=${contract}&token.tokenId=1`
  );
  const balances: Array<{ account: { address: string }; balance: string }> =
    await response.json();
  const holder = balances.find(({ balance }) => Number(balance) > 0)?.account.address;
  if (!holder) {
    throw new Error("The E2E NFT does not exist on Shadownet");
  }
  if (holder === address) {
    return;
  }

  const fromIndex = findSeedIndex(holder);
  if (fromIndex === undefined) {
    throw new Error(`The E2E NFT is held by an unknown address: ${holder}`);
  }

  if ((await getTezBalance(holder)) < 100_000) {
    await transferTezFromSeed({ to: holder, amountMutez: 200_000 });
  }

  await transferFA2({
    contract,
    fromIndex,
    to: address,
    tokenId: "1",
    amount: "1",
  });
  await expect
    .poll(() => getTokenBalanceRaw(address, contract, "1"), { timeout: 120_000 })
    .toBe(1);
};

export const prepareNativeMultisigTokens = async (address: string) => {
  const fixtures = readChainFixtures();
  if (!fixtures) {
    throw new Error("Missing .e2e-chain.json fixtures");
  }

  if (
    (await getTokenBalanceRaw(address, fixtures.fa12, "0")) < TOKEN_MIN_BALANCE
  ) {
    await transferFA12({
      contract: fixtures.fa12,
      fromIndex: 0,
      to: address,
      amount: TOKEN_TOP_UP_AMOUNT,
    });
  }

  if (
    (await getTokenBalanceRaw(address, fixtures.fa2, "0")) < TOKEN_MIN_BALANCE
  ) {
    await transferFA2({
      contract: fixtures.fa2,
      fromIndex: 0,
      to: address,
      tokenId: "0",
      amount: TOKEN_TOP_UP_AMOUNT,
    });
  }

  await ensureNftAt(address, fixtures.fa2);
};

export const getManagerKey = async (pkh: string): Promise<string | null> => {
  const response = await fetch(
    `${SHADOWNET_RPC}/chains/main/blocks/head/context/contracts/${pkh}/manager_key`
  );
  if (!response.ok) {
    return null;
  }
  const managerKey = await response.json().catch(() => null);

  return typeof managerKey === "string" ? managerKey : null;
};

export const waitForMultisigRevealed = async (pkh: string, publicKey: string) => {
  await expect
    .poll(() => getManagerKey(pkh), { timeout: 180_000 })
    .toBe(publicKey);
};

export const hasFinalizableUnstake = async (pkh: string): Promise<boolean> => {
  const response = await fetch(
    `${SHADOWNET_RPC}/chains/main/blocks/head/context/contracts/${pkh}/unstake_requests`
  );
  if (!response.ok) {
    return false;
  }
  const data = await response.json().catch(() => null);

  return Array.isArray(data?.finalizable) && data.finalizable.length > 0;
};
