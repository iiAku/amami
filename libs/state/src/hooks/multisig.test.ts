import { mockImplicitAccount } from "@amami/core";
import { multisigOperationFixture, multisigsFixture } from "@amami/multisig";

import {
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
});
