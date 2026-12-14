import { InMemorySigner } from "@taquito/signer";
import { TezosToolkit } from "@taquito/taquito";

import { SHADOWNET_RPC } from "./chain";
import { SEED, derivePkh } from "./wallet";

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
}) => {
  const tezos = new TezosToolkit(SHADOWNET_RPC);
  tezos.setSignerProvider(
    InMemorySigner.fromMnemonic({
      mnemonic: SEED,
      curve: "ed25519",
      derivationPath: `44'/1729'/${fromIndex}'/0'`,
    })
  );

  const operation = await tezos.contract.transfer({
    to: contract,
    amount: 0,
    parameter: {
      entrypoint: "transfer",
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
    },
  });
  await operation.confirmation(1);
};
