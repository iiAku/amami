import { readFileSync } from "node:fs";
import path from "node:path";

import { InMemorySigner } from "@taquito/signer";
import { MichelsonMap, TezosToolkit } from "@taquito/taquito";
import { stringToBytes } from "@taquito/utils";

import { readChainFixtures, writeChainFixtures } from "./helpers/chain";
import { SEED, derivePkh } from "./helpers/wallet";

const RPC = "https://rpc.shadownet.teztnets.com";

// Pinned CIDs: the NFT artwork and the contract metadata.
const ARTIFACT_CID = "bafybeic2sdtk2yxidwrwvywaikogmammu427rkux5wgn2c3yeqmtoa7u4u";
const METADATA_CID = "bafkreidlj7mlus67bx23fxkoke6i2zykl3m4becz2z24oz7xjzdkuu6nbi";

type OriginateCode = Parameters<TezosToolkit["contract"]["originate"]>[0]["code"];

const loadScript = (file: string): OriginateCode =>
  JSON.parse(
    readFileSync(path.resolve("test/e2e/fixtures/contracts", file), "utf8")
  ) as OriginateCode;

/**
 * Originates the token contracts used by the e2e specs (once, on shadownet)
 * and stores their addresses in `.e2e-chain.json` (gitignored).
 *
 * Does nothing when there is no test wallet or the contracts are already
 * deployed. Delete `.e2e-chain.json` to force a redeployment.
 */
export default async function chainSetup() {
  if (!SEED || readChainFixtures()) {
    return;
  }

  const tezos = new TezosToolkit(RPC);
  tezos.setSignerProvider(
    InMemorySigner.fromMnemonic({
      mnemonic: SEED,
      curve: "ed25519",
      derivationPath: "44'/1729'/0'/0'",
    })
  );
  const owner = derivePkh(0);
  // Unique names so specs can tell this deployment apart from previous ones.
  const suffix = Date.now().toString(36).slice(-5);
  const tokenName = `E2E Token ${suffix}`;
  const nftName = `E2E NFT ${suffix}`;

  const originate = async (code: OriginateCode, storage: unknown) => {
    const operation = await tezos.contract.originate({ code, storage });
    await operation.confirmation(1);
    const contract = await operation.contract();

    return contract.address;
  };

  // FA1.2: the whole supply on the test account.
  const balances = new MichelsonMap();
  balances.set(owner, { approvals: new MichelsonMap(), balance: "1000000" });
  const fa12TokenMetadata = new MichelsonMap();
  const fa12Info = new MichelsonMap<string, string>();
  fa12Info.set("name", stringToBytes("E2E FA1.2"));
  fa12Info.set("symbol", stringToBytes("E2E12"));
  fa12Info.set("decimals", stringToBytes("6"));
  fa12TokenMetadata.set("0", { 0: "0", 1: fa12Info });
  const fa12Metadata = new MichelsonMap<string, string>();
  fa12Metadata.set("", stringToBytes(`ipfs://${METADATA_CID}`));
  const fa12 = await originate(loadScript("fa12.json"), {
    administrator: owner,
    balances,
    debtCeiling: "0",
    governorContractAddress: owner,
    metadata: fa12Metadata,
    paused: false,
    token_metadata: fa12TokenMetadata,
    totalSupply: "1000000",
  });

  // TzKT only creates the FA1.2 token once it sees a transfer event.
  const transfer = await tezos.contract.transfer({
    to: fa12,
    amount: 0,
    parameter: {
      entrypoint: "transfer",
      value: {
        prim: "Pair",
        args: [{ string: owner }, { prim: "Pair", args: [{ string: derivePkh(1) }, { int: "1" }] }],
      },
    },
  });
  await transfer.confirmation(1);

  // FA2: a fungible token (id 0) and an NFT (id 1) on the test account.
  const ledger = new MichelsonMap();
  ledger.set({ 0: owner, 1: 0 }, "1000000");
  ledger.set({ 0: owner, 1: 1 }, "1");

  const tokenMetadata = new MichelsonMap();
  const fungibleInfo = new MichelsonMap<string, string>();
  fungibleInfo.set("name", stringToBytes(tokenName));
  fungibleInfo.set("symbol", stringToBytes("E2E"));
  fungibleInfo.set("decimals", stringToBytes("6"));
  tokenMetadata.set("0", { token_id: "0", token_info: fungibleInfo });

  const nftInfo = new MichelsonMap<string, string>();
  nftInfo.set("name", stringToBytes(nftName));
  nftInfo.set("symbol", stringToBytes("E2E NFT"));
  nftInfo.set("decimals", stringToBytes("0"));
  nftInfo.set("artifactUri", stringToBytes(`ipfs://${ARTIFACT_CID}`));
  nftInfo.set("displayUri", stringToBytes(`ipfs://${ARTIFACT_CID}`));
  nftInfo.set("thumbnailUri", stringToBytes(`ipfs://${ARTIFACT_CID}`));
  tokenMetadata.set("1", { token_id: "1", token_info: nftInfo });

  const totalSupply = new MichelsonMap();
  totalSupply.set("0", "1000000");
  totalSupply.set("1", "1");

  const metadata = new MichelsonMap<string, string>();
  metadata.set("", stringToBytes(`ipfs://${METADATA_CID}`));

  const fa2 = await originate(loadScript("fa2.json"), {
    administrator: owner,
    all_tokens: "2",
    ledger,
    metadata,
    operators: new MichelsonMap(),
    paused: false,
    token_metadata: tokenMetadata,
    total_supply: totalSupply,
  });

  writeChainFixtures({ fa12, fa2, tokenName, nftName });
  console.log(`[e2e] originated token contracts: fa12=${fa12} fa2=${fa2}`);
}
