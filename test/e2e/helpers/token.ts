import { type MichelsonV1Expression } from "@taquito/rpc";
import { InMemorySigner } from "@taquito/signer";
import { TezosToolkit } from "@taquito/taquito";

import { SHADOWNET_RPC } from "./chain";
import { SEED, derivePkh } from "./wallet";

const getSeedToolkit = (fromIndex: number) => {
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

const transferContractCall = async ({
  contract,
  fromIndex,
  value,
}: {
  contract: string;
  fromIndex: number;
  value: MichelsonV1Expression;
}) => {
  const tezos = getSeedToolkit(fromIndex);
  const operation = await tezos.contract.transfer({
    to: contract,
    amount: 0,
    parameter: { entrypoint: "transfer", value },
  });
  await operation.confirmation(1);
};

/**
 * Transfers FA2 tokens directly on chain. Used to keep the test fixtures in a
 * known state (e.g. bringing the NFT back to the wallet account), not to
 * exercise the UI.
 */
export const transferFA2 = async ({
  contract,
  fromIndex,
  to,
  tokenId,
  amount,
}: {
  contract: string;
  fromIndex: number;
  to: string;
  tokenId: string;
  amount: string;
}) =>
  transferContractCall({
    contract,
    fromIndex,
    value: [
      {
        prim: "Pair",
        args: [
          { string: derivePkh(fromIndex) },
          [
            {
              prim: "Pair",
              args: [
                { string: to },
                { prim: "Pair", args: [{ int: tokenId }, { int: amount }] },
              ],
            },
          ],
        ],
      },
    ],
  });

export const transferFA12 = async ({
  contract,
  fromIndex,
  to,
  amount,
}: {
  contract: string;
  fromIndex: number;
  to: string;
  amount: string;
}) =>
  transferContractCall({
    contract,
    fromIndex,
    value: {
      prim: "Pair",
      args: [
        { string: derivePkh(fromIndex) },
        { prim: "Pair", args: [{ string: to }, { int: amount }] },
      ],
    },
  });
