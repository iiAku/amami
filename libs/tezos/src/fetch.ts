import { RpcClient } from "@taquito/rpc";

import { type Network } from "./types";

export const getProtocolSettings = (network: Network) =>
  new RpcClient(network.rpcUrl).getConstants();

export const isAccountRevealed = async (pkh: string, network: Network): Promise<boolean> => {
  const url = `${network.tzktApiUrl}/v1/accounts/${pkh}?select.fields=type,revealed`;
  const { type, revealed } = await fetch(url).then(res => res.json());
  return type !== "empty" && revealed;
};

export const getManagerKey = async (pkh: string, network: Network) => {
  const managerKey = await new RpcClient(network.rpcUrl).getManagerKey(pkh);
  if (!managerKey) {
    return undefined;
  }

  return typeof managerKey === "string" ? managerKey : managerKey.key;
};

export const isAccountRevealedOnChain = async (
  pkh: string,
  network: Network
): Promise<boolean> => Boolean(await getManagerKey(pkh, network));
