import {
  delegationFixture,
  originationFixture,
  tokenTransferFixture,
  transactionFixture,
} from "@amami/core";
import { type TzktCombinedOperation } from "@amami/tzkt";

import { filterDuplicatedTokenTransfers } from "./useGetOperations";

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
