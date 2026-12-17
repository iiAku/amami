import { mockMultisigAccount, mockNativeMultisigAccount } from "@amami/core";
import { multisigOperationFixture, multisigsFixture } from "@amami/multisig";
import { mockBlsAddress, mockContractAddress } from "@amami/tezos";

import { multisigsActions } from "./multisigs";
import { type AmamiStore, makeStore } from "../store";
import { addTestAccount } from "../testUtils";

let store: AmamiStore;
beforeEach(() => {
  store = makeStore();
});

describe("Multisig reducer", () => {
  describe("default values", () => {
    it("store should initialize with empty state", () => {
      expect(store.getState().multisigs).toEqual({
        items: [],
        pendingOperations: {},
        pendingProposals: {},
        labelsMap: {},
      });
    });
  });

  describe("setMultisigs", () => {
    it("should set new multisigs and store their labels", () => {
      store.dispatch(
        multisigsActions.setMultisigs({ multisigs: multisigsFixture, reservedLabels: [] })
      );
      expect(store.getState().multisigs.items).toEqual(
        multisigsFixture.map((multisig, i) => ({
          ...multisig,
          label: `Multisig Account ${i}`,
          type: "multisig",
        }))
      );
      expect(store.getState().multisigs.labelsMap).toEqual(
        Object.fromEntries(
          multisigsFixture.map((multisig, i) => [multisig.address.pkh, `Multisig Account ${i}`])
        )
      );
    });

    it("should set default label for new multisigs", () => {
      const oldMultisigs = [multisigsFixture[0], multisigsFixture[1]];
      const newMultisigs = multisigsFixture;
      store.dispatch(
        multisigsActions.setMultisigs({ multisigs: oldMultisigs, reservedLabels: [] })
      );
      store.dispatch(
        multisigsActions.setMultisigs({ multisigs: newMultisigs, reservedLabels: [] })
      );
      expect(store.getState().multisigs.items).toEqual(
        newMultisigs.map((multisig, i) => ({
          ...multisig,
          label: `Multisig Account ${i}`,
          type: "multisig",
        }))
      );
    });

    it("sets the predefined label for new multisigs", () => {
      const multisig = multisigsFixture[0];

      store.dispatch(
        multisigsActions.addMultisigLabel({ pkh: multisig.address.pkh, label: "test label" })
      );

      store.dispatch(
        multisigsActions.setMultisigs({ multisigs: [multisig], reservedLabels: [] })
      );

      expect(store.getState().multisigs.items).toEqual([
        {
          ...multisig,
          label: "test label",
          type: "multisig",
        },
      ]);
    });

    it("skips default labels reserved by accounts, contacts or other multisigs", () => {
      store.dispatch(
        multisigsActions.setMultisigs({
          multisigs: [mockMultisigAccount(0)],
          reservedLabels: ["Multisig Account 0"],
        })
      );

      expect(store.getState().multisigs.items).toEqual([
        { ...mockMultisigAccount(0), label: "Multisig Account 1", type: "multisig" },
      ]);
    });

    it("skips default labels taken by an existing renamed multisig", () => {
      store.dispatch(
        multisigsActions.setMultisigs({
          multisigs: [mockMultisigAccount(0), mockMultisigAccount(1)],
          reservedLabels: [],
        })
      );
      store.dispatch(
        multisigsActions.setName({
          newName: "Multisig Account 2",
          account: mockMultisigAccount(0),
        })
      );

      store.dispatch(
        multisigsActions.setMultisigs({
          multisigs: [mockMultisigAccount(0), mockMultisigAccount(1), mockMultisigAccount(2)],
          reservedLabels: [],
        })
      );

      expect(store.getState().multisigs.items.map(multisig => multisig.label)).toEqual([
        "Multisig Account 2",
        "Multisig Account 1",
        "Multisig Account 3",
      ]);
    });

    it("keeps renamed labels after switching networks", () => {
      store.dispatch(
        multisigsActions.setMultisigs({
          multisigs: [mockMultisigAccount(0)],
          reservedLabels: [],
        })
      );
      store.dispatch(
        multisigsActions.setName({
          newName: "Treasury",
          account: mockMultisigAccount(0),
        })
      );

      store.dispatch(
        multisigsActions.setMultisigs({
          multisigs: [mockMultisigAccount(1)],
          reservedLabels: [],
        })
      );
      store.dispatch(
        multisigsActions.setMultisigs({
          multisigs: [mockMultisigAccount(0)],
          reservedLabels: [],
        })
      );

      expect(store.getState().multisigs.items[0].label).toEqual("Treasury");
    });

    it("preserves native multisig accounts when contract multisigs are refreshed", () => {
      const native = mockNativeMultisigAccount(0);
      store.dispatch(multisigsActions.addNativeMultisig(native));
      store.dispatch(
        multisigsActions.setMultisigs({
          multisigs: [mockMultisigAccount(1)],
          reservedLabels: [],
        })
      );

      expect(store.getState().multisigs.items).toEqual([
        native,
        { ...mockMultisigAccount(1), label: "Multisig Account 0", type: "multisig" },
      ]);
    });
  });

  describe("native multisig accounts and pending proposals", () => {
    it("adds a native multisig account and saves its label", () => {
      const native = mockNativeMultisigAccount(0);
      store.dispatch(multisigsActions.addNativeMultisig(native));

      expect(store.getState().multisigs.items).toEqual([native]);
      expect(store.getState().multisigs.labelsMap[native.address.pkh]).toEqual(native.label);
    });

    it("rejects a duplicate native multisig address", () => {
      const native = mockNativeMultisigAccount(0);
      store.dispatch(multisigsActions.addNativeMultisig(native));

      expect(() => store.dispatch(multisigsActions.addNativeMultisig(native))).toThrow(
        `Can't add account with address ${native.address.pkh} because it already exists.`
      );
    });

    it("stores, updates and removes native pending proposals", () => {
      const native = mockNativeMultisigAccount(0);
      const proposal = {
        id: "request-1",
        multisigAddress: native.address.pkh,
        networkName: "mainnet",
        operations: [],
        estimates: [],
        unsignedBytes: "aa",
        watermarkedBytes: "03aa",
        branch: "branch",
        counter: 1,
        protocol: "proto",
        createdAt: 1,
        signatureShares: [],
      };
      store.dispatch(multisigsActions.setNativePendingProposal(proposal));
      store.dispatch(
        multisigsActions.setNativePendingProposal({
          ...proposal,
          signatureShares: [
            { requestId: "request-1", participant: native.address.pkh, signature: "BLsig" },
          ],
        })
      );

      expect(store.getState().multisigs.pendingProposals[native.address.pkh]).toEqual([
        {
          ...proposal,
          signatureShares: [
            { requestId: "request-1", participant: native.address.pkh, signature: "BLsig" },
          ],
        },
      ]);

      store.dispatch(
        multisigsActions.removeNativePendingProposal({
          multisigAddress: native.address.pkh,
          id: proposal.id,
        })
      );
      expect(store.getState().multisigs.pendingProposals[native.address.pkh]).toBeUndefined();
    });

    it("saves the aggregated proof on the native account", () => {
      const native = mockNativeMultisigAccount(0, { proof: undefined });
      store.dispatch(multisigsActions.addNativeMultisig(native));
      store.dispatch(
        multisigsActions.setNativeMultisigProof({ pkh: native.address.pkh, proof: "BLsigProof" })
      );

      expect(store.getState().multisigs.items[0]).toEqual({
        ...native,
        proof: "BLsigProof",
      });
    });

    it("persists setup progress, proof fragments and updates pending stages", () => {
      const native = mockNativeMultisigAccount(0, { proof: undefined });
      const setup = {
        role: "coordinator" as const,
        stage: "share-invite" as const,
        networkName: "mainnet",
        chainId: "NetX",
      };
      store.dispatch(multisigsActions.addNativeMultisig(native));
      store.dispatch(
        multisigsActions.setNativeMultisigSetup({ pkh: native.address.pkh, setup })
      );
      store.dispatch(
        multisigsActions.setNativeMultisigStage({
          pkh: native.address.pkh,
          stage: "collect-proof-fragments",
        })
      );
      store.dispatch(
        multisigsActions.setNativeMultisigProofFragment({
          pkh: native.address.pkh,
          participant: mockBlsAddress().pkh,
          fragment: "BLsigFragment",
        })
      );

      expect(store.getState().multisigs.items[0]).toEqual(
        expect.objectContaining({
          setup: { ...setup, stage: "collect-proof-fragments" },
          proofFragments: { [mockBlsAddress().pkh]: "BLsigFragment" },
        })
      );

      store.dispatch(
        multisigsActions.setNativeMultisigProof({
          pkh: native.address.pkh,
          proof: "BLsigProof",
          setup: { ...setup, stage: "share-ready" },
        })
      );
      expect(store.getState().multisigs.items[0]).toEqual(
        expect.objectContaining({
          proof: "BLsigProof",
          setup: { ...setup, stage: "share-ready" },
        })
      );
      expect(
        (store.getState().multisigs.items[0] as any).proofFragments
      ).toBeUndefined();

      const proposal = {
        id: "request-1",
        multisigAddress: native.address.pkh,
        networkName: "mainnet",
        chainId: "NetX",
        operations: [],
        estimates: [],
        unsignedBytes: "aa",
        watermarkedBytes: "03aa",
        branch: "branch",
        counter: 1,
        protocol: "proto",
        createdAt: 1,
        expiresAt: 10,
        signatureShares: [],
        wizardStage: "share-request" as const,
      };
      store.dispatch(multisigsActions.setNativePendingProposal(proposal));
      store.dispatch(
        multisigsActions.setNativePendingProposalStage({
          multisigAddress: native.address.pkh,
          id: proposal.id,
          wizardStage: "collect-signatures",
        })
      );
      expect(store.getState().multisigs.pendingProposals[native.address.pkh]).toEqual([
        { ...proposal, wizardStage: "collect-signatures" },
      ]);

      store.dispatch(
        multisigsActions.setNativeMultisigSetup({ pkh: native.address.pkh, setup: null })
      );
      expect((store.getState().multisigs.items[0] as any).setup).toBeUndefined();
    });
  });

  describe("setName", () => {
    it("should not do anything if account does not exist", () => {
      const account = mockMultisigAccount(0);
      addTestAccount(store, account);
      store.dispatch(
        multisigsActions.setName({
          newName: "new name",
          account: { ...account, address: mockContractAddress(2) },
        })
      );

      expect(store.getState().multisigs.items).toEqual([account]);
    });

    it("should update the label", () => {
      const account = mockMultisigAccount(0);
      addTestAccount(store, account);
      store.dispatch(
        multisigsActions.setName({
          newName: "new name",
          account,
        })
      );

      expect(store.getState().multisigs.items).toEqual([{ ...account, label: "new name" }]);
      expect(store.getState().multisigs.labelsMap[account.address.pkh]).toEqual("new name");
    });
  });

  describe("setPendingOperations", () => {
    it("should build mapping for multisig operations", () => {
      const operation1 = multisigOperationFixture;
      const operation2 = { ...multisigOperationFixture, id: "2" };
      const operation3 = { ...multisigOperationFixture, bigmapId: 1 };
      store.dispatch(multisigsActions.setPendingOperations([operation1, operation2, operation3]));
      expect(store.getState().multisigs.pendingOperations).toEqual({
        "0": [
          {
            approvals: [
              {
                pkh: "pkh",
                type: "implicit",
              },
            ],
            bigmapId: 0,
            id: "1",
            rawActions:
              '[{"prim":"DROP"},{"prim":"NIL","args":[{"prim":"operation"}]},{"prim":"PUSH","args":[{"prim":"key_hash"},{"bytes":"005fd0a7ece135cecfd71fcf78cf6656d5047fb980"}]},{"prim":"IMPLICIT_ACCOUNT"},{"prim":"PUSH","args":[{"prim":"mutez"},{"int":"100000"}]},{"prim":"UNIT"},{"prim":"TRANSFER_TOKENS"},{"prim":"CONS"}]',
          },
          {
            approvals: [
              {
                pkh: "pkh",
                type: "implicit",
              },
            ],
            bigmapId: 0,
            id: "2",
            rawActions:
              '[{"prim":"DROP"},{"prim":"NIL","args":[{"prim":"operation"}]},{"prim":"PUSH","args":[{"prim":"key_hash"},{"bytes":"005fd0a7ece135cecfd71fcf78cf6656d5047fb980"}]},{"prim":"IMPLICIT_ACCOUNT"},{"prim":"PUSH","args":[{"prim":"mutez"},{"int":"100000"}]},{"prim":"UNIT"},{"prim":"TRANSFER_TOKENS"},{"prim":"CONS"}]',
          },
        ],
        "1": [
          {
            approvals: [
              {
                pkh: "pkh",
                type: "implicit",
              },
            ],
            bigmapId: 1,
            id: "1",
            rawActions:
              '[{"prim":"DROP"},{"prim":"NIL","args":[{"prim":"operation"}]},{"prim":"PUSH","args":[{"prim":"key_hash"},{"bytes":"005fd0a7ece135cecfd71fcf78cf6656d5047fb980"}]},{"prim":"IMPLICIT_ACCOUNT"},{"prim":"PUSH","args":[{"prim":"mutez"},{"int":"100000"}]},{"prim":"UNIT"},{"prim":"TRANSFER_TOKENS"},{"prim":"CONS"}]',
          },
        ],
      });
    });
  });

  describe("addMultisigLabel", () => {
    it("sets the multisig label", () => {
      const { pkh } = mockContractAddress(0);
      store.dispatch(multisigsActions.addMultisigLabel({ pkh, label: "test label" }));

      expect(store.getState().multisigs.labelsMap).toEqual({ [pkh]: "test label" });
    });
  });

  describe("removeMultisigsData", () => {
    beforeEach(() => {
      store.dispatch(
        multisigsActions.setMultisigs({
          multisigs: [mockMultisigAccount(0), mockMultisigAccount(1), mockMultisigAccount(2)],
          reservedLabels: [],
        })
      );
    });

    it("removes obsolete multisigs", () => {
      store.dispatch(
        multisigsActions.removeMultisigsData([
          mockContractAddress(0).pkh,
          mockContractAddress(2).pkh,
        ])
      );

      expect(store.getState().multisigs.items).toEqual([mockMultisigAccount(1)]);
    });

    it("removes labels", () => {
      store.dispatch(
        multisigsActions.addMultisigLabel({ pkh: mockContractAddress(0).pkh, label: "Multisig 0" })
      );
      store.dispatch(
        multisigsActions.addMultisigLabel({ pkh: mockContractAddress(1).pkh, label: "Multisig 1" })
      );

      store.dispatch(
        multisigsActions.removeMultisigsData([
          mockContractAddress(0).pkh,
          mockContractAddress(2).pkh,
        ])
      );

      expect(store.getState().multisigs.labelsMap).toEqual({
        [mockContractAddress(1).pkh]: "Multisig 1",
      });
    });

    it("removes pending operations", () => {
      // pending operations for multisig 0 (bigmapId: 0)
      const operation1 = multisigOperationFixture;
      const operation2 = { ...multisigOperationFixture, id: "2" };
      // pending operation for multisig 1
      const operation3 = { ...multisigOperationFixture, bigmapId: 1 };
      store.dispatch(multisigsActions.setPendingOperations([operation1, operation2, operation3]));

      store.dispatch(
        multisigsActions.removeMultisigsData([
          mockContractAddress(0).pkh,
          mockContractAddress(2).pkh,
        ])
      );

      expect(store.getState().multisigs.pendingOperations).toEqual({
        "1": [
          {
            approvals: [
              {
                pkh: "pkh",
                type: "implicit",
              },
            ],
            bigmapId: 1,
            id: "1",
            rawActions:
              '[{"prim":"DROP"},{"prim":"NIL","args":[{"prim":"operation"}]},{"prim":"PUSH","args":[{"prim":"key_hash"},{"bytes":"005fd0a7ece135cecfd71fcf78cf6656d5047fb980"}]},{"prim":"IMPLICIT_ACCOUNT"},{"prim":"PUSH","args":[{"prim":"mutez"},{"int":"100000"}]},{"prim":"UNIT"},{"prim":"TRANSFER_TOKENS"},{"prim":"CONS"}]',
          },
        ],
      });
    });
  });
});
