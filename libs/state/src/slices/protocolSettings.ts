import { DefaultNetworks, type Network, type NetworkName } from "@amami/tezos";
import { createSlice } from "@reduxjs/toolkit";
import { fromPairs } from "@amami/utils";

type ProtocolSettings = {
  // cycles until an unstake request becomes finalizable; exposed directly by the RPC
  // since Rio (022), previously max_slashing_period + consensus_rights_delay
  unstakeFinalizationDelay: number;
  consensusRightsDelay: number;
};

type State = Record<NetworkName, ProtocolSettings | undefined>;

// Fallback for networks whose RPC constants have not loaded yet; keep in sync
// with the current Tezos protocol defaults.
export const defaultProtocolSettings: ProtocolSettings = {
  unstakeFinalizationDelay: 3,
  consensusRightsDelay: 2,
};

export const protocolSettingsInitialState: State = fromPairs(
  DefaultNetworks.map(network => [network.name, { ...defaultProtocolSettings }])
);

export const protocolSettingsSlice = createSlice({
  name: "protocolSettings",
  initialState: protocolSettingsInitialState,
  reducers: {
    update: (
      state,
      {
        payload: { network, settings },
      }: { payload: { network: Network; settings: ProtocolSettings } }
    ) => {
      state[network.name] = settings;
    },
  },
});

export const protocolSettingsActions = protocolSettingsSlice.actions;
