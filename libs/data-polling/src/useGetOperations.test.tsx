import {
  delegationFixture,
  mockMnemonicAccount,
  originationFixture,
  tokenTransferFixture,
  transactionFixture,
} from "@amami/core";
import { assetsActions } from "@amami/state";
import {
  type TzktCombinedOperation,
  getCombinedOperations,
  getRelatedTokenTransfers,
} from "@amami/tzkt";
import { type InfiniteData, QueryClient } from "@tanstack/react-query";

import { act, renderHook, waitFor } from "./testUtils";
import { filterDuplicatedTokenTransfers, useGetOperations } from "./useGetOperations";

vi.mock("@amami/tzkt", async () => ({
  ...(await vi.importActual("@amami/tzkt")),
  getCombinedOperations: vi.fn(),
  getRelatedTokenTransfers: vi.fn(),
}));

test("filterDuplicatedTokenTransfers", () => {
  const operations: TzktCombinedOperation[] = [
    transactionFixture({ id: 0 }),
    delegationFixture({ id: 1 }),
    transactionFixture({ id: 2 }),
    originationFixture({ id: 3 }),
    tokenTransferFixture({ id: 4, transactionId: 1 }),
    tokenTransferFixture({ id: 5, originationId: 3 }),
    originationFixture({ id: 6 }),
    delegationFixture({ id: 7 }),
    tokenTransferFixture({ id: 8, transactionId: 9 }),
    transactionFixture({ id: 9 }),
  ];

  expect(filterDuplicatedTokenTransfers(operations)).toEqual([
    transactionFixture({ id: 0 }),
    delegationFixture({ id: 1 }),
    transactionFixture({ id: 2 }),
    originationFixture({ id: 3 }),
    tokenTransferFixture({ id: 5, originationId: 3 }),
    originationFixture({ id: 6 }),
    delegationFixture({ id: 7 }),
    transactionFixture({ id: 9 }),
  ]);
});

test("filterDuplicatedTokenTransfers keeps one transaction row for multiple transfers", () => {
  const operations: TzktCombinedOperation[] = [
    transactionFixture({ id: 10 }),
    tokenTransferFixture({ id: 11, transactionId: 10 }),
    tokenTransferFixture({ id: 12, transactionId: 10 }),
    tokenTransferFixture({ id: 13, transactionId: 10 }),
  ];

  expect(filterDuplicatedTokenTransfers(operations)).toEqual([transactionFixture({ id: 10 })]);
});

describe("useGetOperations", () => {
  it("merges refreshed operations into the newest page without adding pages", async () => {
    const account = mockMnemonicAccount(0);
    const queryClient = new QueryClient();
    vi.mocked(getRelatedTokenTransfers).mockResolvedValue([]);
    vi.mocked(getCombinedOperations)
      .mockResolvedValueOnce([transactionFixture({ id: 10 })])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([transactionFixture({ id: 12 })]);

    const { result, store } = renderHook(() => useGetOperations([account]), { queryClient });

    const getPages = () =>
      queryClient.getQueriesData<InfiniteData<TzktCombinedOperation[], unknown>>({
        queryKey: ["operations"],
      })[0][1]!.pages;

    await waitFor(() => expect(result.current.operations.map(op => op.id)).toEqual([10]));
    expect(getPages()).toHaveLength(1);

    await act(async () => {
      store.dispatch(assetsActions.refetch());
    });
    await waitFor(() => expect(getCombinedOperations).toHaveBeenCalledTimes(2));
    expect(getCombinedOperations).toHaveBeenNthCalledWith(
      2,
      [account.address.pkh],
      expect.anything(),
      { lastId: 10, sort: "asc" }
    );
    expect(getPages()).toEqual([[transactionFixture({ id: 10 })]]);

    await act(async () => {
      store.dispatch(assetsActions.refetch());
    });
    await waitFor(() => expect(result.current.operations.map(op => op.id)).toEqual([12, 10]));
    expect(getCombinedOperations).toHaveBeenNthCalledWith(
      3,
      [account.address.pkh],
      expect.anything(),
      { lastId: 10, sort: "asc" }
    );
    expect(getPages()).toEqual([
      [transactionFixture({ id: 12 }), transactionFixture({ id: 10 })],
    ]);
  });
});
