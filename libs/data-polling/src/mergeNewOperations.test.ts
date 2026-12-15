import { delegationFixture, transactionFixture } from "@amami/core";

import { mergeNewOperations } from "./mergeNewOperations";

test("merges new operations into the first page ordered by descending id", () => {
  const pages = [
    [transactionFixture({ id: 10 }), transactionFixture({ id: 9 })],
    [transactionFixture({ id: 2 })],
  ];

  expect(
    mergeNewOperations(pages, [
      transactionFixture({ id: 11 }),
      delegationFixture({ id: 12 }),
    ])
  ).toEqual([
    [
      delegationFixture({ id: 12 }),
      transactionFixture({ id: 11 }),
      transactionFixture({ id: 10 }),
      transactionFixture({ id: 9 }),
    ],
    [transactionFixture({ id: 2 })],
  ]);
});

test("returns the same pages reference when there are no new operations", () => {
  const pages = [[transactionFixture({ id: 10 })]];

  expect(mergeNewOperations(pages, [])).toBe(pages);
});

test("ignores already loaded operations and returns the same pages reference", () => {
  const pages = [[transactionFixture({ id: 10 }), transactionFixture({ id: 9 })]];

  expect(
    mergeNewOperations(pages, [transactionFixture({ id: 10 }), transactionFixture({ id: 9 })])
  ).toBe(pages);
});

test("deduplicates repeated operations in the incoming batch", () => {
  const pages = [[transactionFixture({ id: 10 })]];

  expect(
    mergeNewOperations(pages, [transactionFixture({ id: 11 }), transactionFixture({ id: 11 })])
  ).toEqual([[transactionFixture({ id: 11 }), transactionFixture({ id: 10 })]]);
});

test("keeps older pages untouched and handles an empty first page", () => {
  const olderPage = [transactionFixture({ id: 5 })];

  expect(mergeNewOperations([[], olderPage], [transactionFixture({ id: 8 })])).toEqual([
    [transactionFixture({ id: 8 })],
    olderPage,
  ]);
});
