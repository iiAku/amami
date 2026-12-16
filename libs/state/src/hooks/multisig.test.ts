import { mockImplicitAccount, mockNativeMultisigAccount } from "@amami/core";
import { multisigOperationFixture, multisigsFixture } from "@amami/multisig";

import {
  useGetNativePendingProposals,
  useGetPendingMultisigOperations,
  usePendingMultisigOperationCount,
} from "./multisig";
import { multisigsActions } from "../slices";
import { type AmamiStore, makeStore } from "../store";
import { addTestAccounts, renderHook } from "../testUtils";

let store: AmamiStore;
beforeEach(() => {
  store = makeStore();
});

describe("useGetPendingMultisigOperations", () => {
  it("sorts operations by id", () => {
    const operation1 = multisigOperationFixture;
    const operation2 = { ...multisigOperationFixture, id: "2" };
    addTestAccounts(store, multisigsFixture);
    store.dispatch(multisigsActions.setPendingOperations([operation1, operation2]));

    const {
      result: { current: getMultisigOperations },
    } = renderHook(() => useGetPendingMultisigOperations(), { store });

    expect(getMultisigOperations(multisigsFixture[0])).toEqual([
      {
        id: "2",
        bigmapId: 0,
        rawActions:
          '[{"prim":"DROP"},{"prim":"NIL","args":[{"prim":"operation"}]},{"prim":"PUSH","args":[{"prim":"key_hash"},{"bytes":"005fd0a7ece135cecfd71fcf78cf6656d5047fb980"}]},{"prim":"IMPLICIT_ACCOUNT"},{"prim":"PUSH","args":[{"prim":"mutez"},{"int":"100000"}]},{"prim":"UNIT"},{"prim":"TRANSFER_TOKENS"},{"prim":"CONS"}]',
        approvals: [
          {
            pkh: "pkh",
            type: "implicit",
          },
        ],
      },
      {
        id: "1",
        bigmapId: 0,
        rawActions:
          '[{"prim":"DROP"},{"prim":"NIL","args":[{"prim":"operation"}]},{"prim":"PUSH","args":[{"prim":"key_hash"},{"bytes":"005fd0a7ece135cecfd71fcf78cf6656d5047fb980"}]},{"prim":"IMPLICIT_ACCOUNT"},{"prim":"PUSH","args":[{"prim":"mutez"},{"int":"100000"}]},{"prim":"UNIT"},{"prim":"TRANSFER_TOKENS"},{"prim":"CONS"}]',
        approvals: [
          {
            pkh: "pkh",
            type: "implicit",
          },
        ],
      },
    ]);
  });
});

describe("usePendingMultisigOperationCount", () => {
  it("counts the pending operations of a multisig", () => {
    addTestAccounts(store, multisigsFixture);
    store.dispatch(
      multisigsActions.setPendingOperations([
        multisigOperationFixture,
        { ...multisigOperationFixture, id: "2" },
      ])
    );

    const { result } = renderHook(
      () => usePendingMultisigOperationCount(multisigsFixture[0]),
      { store }
    );

    expect(result.current).toBe(2);
  });

  it("is 0 for accounts that are not multisig", () => {
    const { result } = renderHook(
      () => usePendingMultisigOperationCount(mockImplicitAccount(0)),
      { store }
    );

    expect(result.current).toBe(0);
  });

  it("counts native multisig pending proposals", () => {
    const native = mockNativeMultisigAccount(0);
    store.dispatch(
      multisigsActions.setNativePendingProposal({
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
      })
    );

    const { result } = renderHook(() => usePendingMultisigOperationCount(native), { store });
    expect(result.current).toBe(1);
  });
});

describe("useGetNativePendingProposals", () => {
  it("returns the proposals of a native multisig sorted by newest first", () => {
    const native = mockNativeMultisigAccount(0);
    const base = {
      multisigAddress: native.address.pkh,
      networkName: "mainnet",
      operations: [],
      estimates: [],
      unsignedBytes: "aa",
      watermarkedBytes: "03aa",
      branch: "branch",
      counter: 1,
      protocol: "proto",
      signatureShares: [],
    };
    store.dispatch(
      multisigsActions.setNativePendingProposal({ ...base, id: "old", createdAt: 1 })
    );
    store.dispatch(
      multisigsActions.setNativePendingProposal({ ...base, id: "new", createdAt: 2 })
    );

    const {
      result: { current: getPendingProposals },
    } = renderHook(() => useGetNativePendingProposals(), { store });

    expect(getPendingProposals(native).map(({ id }) => id)).toEqual(["new", "old"]);
  });
});
