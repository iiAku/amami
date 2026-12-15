import { type MultisigAccount } from "@amami/core";
import {
  type Multisig,
  type MultisigOperation,
  type MultisigPendingOperations,
} from "@amami/multisig";
import { type RawPkh } from "@amami/tezos";
import { createSlice } from "@reduxjs/toolkit";
import { fromPairs, groupBy, omit } from "@amami/utils";

type State = {
  items: MultisigAccount[];
  pendingOperations: MultisigPendingOperations;
  /**
   * Persisted labels of known multisigs, keyed by contract address, across
   * networks. It keeps the name chosen at origination and any rename, and lets
   * uniqueness checks see multisigs that are not in the current network's
   * `items` yet.
   */
  labelsMap: Record<RawPkh, string>;
};

export const multisigsInitialState: State = { items: [], pendingOperations: {}, labelsMap: {} };

export const multisigsSlice = createSlice({
  name: "multisigs",
  initialState: multisigsInitialState,
  reducers: {
    reset: () => multisigsInitialState,
    // to be used only for testing
    mockAddAccount: (state, { payload }: { payload: Multisig }) => {
      state.items.push({
        label: `Multisig Account ${state.items.length}`,
        type: "multisig",
        ...payload,
      });
    },
    setMultisigs: (
      state,
      { payload }: { payload: { multisigs: Multisig[]; reservedLabels: string[] } }
    ) => {
      const { multisigs, reservedLabels } = payload;
      const labelsByAddress = fromPairs(
        state.items.map(multisig => [multisig.address.pkh, multisig.label])
      );
      const usedLabels = new Set([
        ...reservedLabels,
        ...Object.values(state.labelsMap),
        ...state.items.map(multisig => multisig.label),
      ]);

      state.items = multisigs.map((multisig, i) => {
        const pkh = multisig.address.pkh;
        let label = labelsByAddress[pkh] || state.labelsMap[pkh];

        if (!label) {
          let index = i;
          do {
            label = `Multisig Account ${index}`;
            index++;
          } while (usedLabels.has(label));
        }

        usedLabels.add(label);
        state.labelsMap[pkh] = label;
        return { ...multisig, label, type: "multisig" };
      });
    },
    addMultisigLabel: (
      state,
      { payload: { pkh, label } }: { payload: { pkh: RawPkh; label: string } }
    ) => {
      state.labelsMap[pkh] = label;
    },
    setPendingOperations: (state, { payload }: { payload: MultisigOperation[] }) => {
      state.pendingOperations = groupBy(payload, operation => operation.bigmapId);
    },
    // Do not call this directly, use the RenameAccount thunk
    setName: (state, { payload }: { payload: { newName: string; account: MultisigAccount } }) => {
      const {
        account: {
          address: { pkh },
        },
        newName,
      } = payload;

      const account = state.items.find(multisig => multisig.address.pkh === pkh);

      if (account) {
        account.label = newName;
        state.labelsMap[pkh] = newName;
      }
    },
    // Does not remove multisigs itself, they will be overwritten on the next data refetch.
    removeMultisigsData: (state, { payload: addresses }: { payload: RawPkh[] }) => {
      const operationIdsToRemove = state.items
        .filter(multisig => addresses.includes(multisig.address.pkh))
        .map(multisig => String(multisig.pendingOperationsBigmapId));

      state.items = state.items.filter(
        multisig => !addresses.includes(multisig.address.pkh)
      );
      state.pendingOperations = omit(state.pendingOperations, operationIdsToRemove);
      state.labelsMap = omit(state.labelsMap, addresses);
    },
  },
});

export const multisigsActions = multisigsSlice.actions;
