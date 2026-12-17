import {
  type MultisigAccount,
  type NativeMultisigAccount,
  type NativeMultisigPendingOperation,
  type NativeMultisigProposalStage,
  type NativeMultisigSetup,
  type NativeMultisigSetupStage,
  isNativeMultisigAccount,
} from "@amami/core";
import {
  type Multisig,
  type MultisigOperation,
  type MultisigPendingOperations,
} from "@amami/multisig";
import { type RawPkh } from "@amami/tezos";
import { CustomError, fromPairs, groupBy, omit } from "@amami/utils";
import { createSlice } from "@reduxjs/toolkit";

type State = {
  items: (MultisigAccount | NativeMultisigAccount)[];
  pendingOperations: MultisigPendingOperations;
  /** Locally persisted signing requests for native multisig accounts. */
  pendingProposals: Record<RawPkh, NativeMultisigPendingOperation[] | undefined>;
  /**
   * Persisted labels of known multisigs, keyed by address, across networks. It
   * keeps the name chosen at creation and any rename, and lets uniqueness checks
   * see multisigs that are not in the current network's `items` yet.
   */
  labelsMap: Record<RawPkh, string>;
};

export const multisigsInitialState: State = {
  items: [],
  pendingOperations: {},
  pendingProposals: {},
  labelsMap: {},
};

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
    addNativeMultisig: (state, { payload }: { payload: NativeMultisigAccount }) => {
      if (state.items.some(multisig => multisig.address.pkh === payload.address.pkh)) {
        throw new CustomError(
          `Can't add account with address ${payload.address.pkh} because it already exists.`
        );
      }
      state.items.push(payload);
      state.labelsMap[payload.address.pkh] = payload.label;
    },
    setNativeMultisigProof: (
      state,
      {
        payload: {
          pkh,
          proof,
          setup,
        },
      }: {
        payload: {
          pkh: RawPkh;
          proof: string;
          setup?: NativeMultisigSetup | null;
        };
      }
    ) => {
      const account = state.items.find(
        (item): item is NativeMultisigAccount =>
          isNativeMultisigAccount(item) && item.address.pkh === pkh
      );
      if (account) {
        account.proof = proof;
        delete account.proofFragments;
        if (setup === null) {
          delete account.setup;
        } else if (setup) {
          account.setup = setup;
        }
      }
    },
    setNativeMultisigSetup: (
      state,
      { payload: { pkh, setup } }: { payload: { pkh: RawPkh; setup: NativeMultisigSetup | null } }
    ) => {
      const account = state.items.find(
        (item): item is NativeMultisigAccount =>
          isNativeMultisigAccount(item) && item.address.pkh === pkh
      );
      if (!account) {
        return;
      }
      if (setup === null) {
        delete account.setup;
      } else {
        account.setup = setup;
      }
    },
    setNativeMultisigStage: (
      state,
      { payload: { pkh, stage } }: { payload: { pkh: RawPkh; stage: NativeMultisigSetupStage } }
    ) => {
      const account = state.items.find(
        (item): item is NativeMultisigAccount =>
          isNativeMultisigAccount(item) && item.address.pkh === pkh
      );
      if (account?.setup) {
        account.setup.stage = stage;
      }
    },
    setNativeMultisigProofFragment: (
      state,
      {
        payload: { pkh, participant, fragment },
      }: { payload: { pkh: RawPkh; participant: RawPkh; fragment: string } }
    ) => {
      const account = state.items.find(
        (item): item is NativeMultisigAccount =>
          isNativeMultisigAccount(item) && item.address.pkh === pkh
      );
      if (account) {
        account.proofFragments = {
          ...account.proofFragments,
          [participant]: fragment,
        };
      }
    },
    setMultisigs: (
      state,
      { payload }: { payload: { multisigs: Multisig[]; reservedLabels: string[] } }
    ) => {
      const { multisigs, reservedLabels } = payload;
      const nativeItems = state.items.filter(isNativeMultisigAccount);
      const labelsByAddress = fromPairs(
        state.items.map(multisig => [multisig.address.pkh, multisig.label])
      );
      const usedLabels = new Set([
        ...reservedLabels,
        ...Object.values(state.labelsMap),
        ...state.items.map(multisig => multisig.label),
      ]);

      state.items = [
        ...nativeItems,
        ...multisigs.map((multisig, i) => {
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
          return { ...multisig, label, type: "multisig" as const };
        }),
      ];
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
    setNativePendingProposal: (
      state,
      { payload: proposal }: { payload: NativeMultisigPendingOperation }
    ) => {
      const proposals = state.pendingProposals[proposal.multisigAddress] ?? [];
      state.pendingProposals[proposal.multisigAddress] = [
        proposal,
        ...proposals.filter(({ id }) => id !== proposal.id),
      ];
    },
    setNativePendingProposalStage: (
      state,
      {
        payload: { multisigAddress, id, wizardStage },
      }: {
        payload: {
          multisigAddress: RawPkh;
          id: string;
          wizardStage: NativeMultisigProposalStage;
        };
      }
    ) => {
      const proposal = state.pendingProposals[multisigAddress]?.find(
        proposal => proposal.id === id
      );
      if (proposal) {
        proposal.wizardStage = wizardStage;
      }
    },
    removeNativePendingProposal: (
      state,
      { payload: { multisigAddress, id } }: { payload: { multisigAddress: RawPkh; id: string } }
    ) => {
      const remaining = (state.pendingProposals[multisigAddress] ?? []).filter(
        proposal => proposal.id !== id
      );
      state.pendingProposals[multisigAddress] = remaining.length > 0 ? remaining : undefined;
    },
    // Do not call this directly, use the RenameAccount thunk
    setName: (state, { payload }: { payload: { newName: string; account: MultisigAccount | NativeMultisigAccount } }) => {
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
      const removedItems = state.items.filter(multisig => addresses.includes(multisig.address.pkh));
      const operationIdsToRemove = removedItems
        .filter((item): item is MultisigAccount => !isNativeMultisigAccount(item))
        .map(multisig => String((multisig as MultisigAccount).pendingOperationsBigmapId));

      state.items = state.items.filter(
        multisig => !addresses.includes(multisig.address.pkh)
      );
      state.pendingOperations = omit(state.pendingOperations, operationIdsToRemove);
      state.pendingProposals = omit(state.pendingProposals, addresses);
      state.labelsMap = omit(state.labelsMap, addresses);
    },
  },
});

export const multisigsActions = multisigsSlice.actions;
