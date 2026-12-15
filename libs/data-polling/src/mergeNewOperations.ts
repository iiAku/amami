import { type TzktCombinedOperation } from "@amami/tzkt";

/**
 * Merges the newest fetched operations into the first page of the loaded pages.
 *
 * `pages` are ordered from newest to oldest and each page is ordered descending by id.
 * `newOperations` contains operations newer than the newest loaded one.
 *
 * Returns the same `pages` reference when there is nothing new so react-query
 * doesn't notify observers or recompute `select` on empty polls.
 */
export const mergeNewOperations = (
  pages: TzktCombinedOperation[][],
  newOperations: TzktCombinedOperation[]
): TzktCombinedOperation[][] => {
  if (newOperations.length === 0) {
    return pages;
  }

  const loadedIds = new Set(pages.flat().map(operation => operation.id));
  const freshOperations = newOperations.filter(operation => {
    if (loadedIds.has(operation.id)) {
      return false;
    }

    loadedIds.add(operation.id);
    return true;
  });

  if (freshOperations.length === 0) {
    return pages;
  }

  const mergedFirstPage = [...freshOperations, ...(pages[0] ?? [])].sort((a, b) => b.id - a.id);
  return [mergedFirstPage, ...pages.slice(1)];
};
