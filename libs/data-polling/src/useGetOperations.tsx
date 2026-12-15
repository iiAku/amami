/* istanbul ignore file */
import { type Account } from "@amami/core";
import {
  type AppDispatch,
  assetsActions,
  tokensActions,
  useAppDispatch,
  useSelectedNetwork,
} from "@amami/state";
import { BLOCK_TIME, type Network, type RawPkh } from "@amami/tezos";
import {
  type TokenTransferOperation,
  type TzktCombinedOperation,
  getCombinedOperations,
  getRelatedTokenTransfers,
} from "@amami/tzkt";
import {
  type InfiniteData,
  type InfiniteQueryObserverBaseResult,
  useInfiniteQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { maxBy } from "@amami/utils";
import { useCallback, useEffect, useMemo, useRef } from "react";

import { mergeNewOperations } from "./mergeNewOperations";
import { useReactQueryErrorHandler } from "./useReactQueryErrorHandler";
import { useRefetchTrigger } from "./useRefetchTrigger";

type QueryParams =
  | {
    lastId?: number;
    limit?: number;
    sort?: "asc" | "desc";
  }
  | undefined;

type UseGetOperationsResult = {
  operations: TzktCombinedOperation[];
  isFirstLoad: boolean;
  isLoading: boolean;
  hasMore: boolean;
  loadMore: InfiniteQueryObserverBaseResult["fetchNextPage"];
};

/**
 * Hook to fetch operations for given addresses.
 *
 * It fetches the latest operations on the first load and allows
 * to load more (older) operations as needed.
 *
 * Every {@link BLOCK_TIME} it fetches the operations newer than the newest loaded
 * one and merges them into the newest page, without adding new pages.
 *
 * If the refresh button is clicked then it will trigger this behaviour immediately.
 *
 * Loaded pages are kept in the react-query cache so navigating away and back
 * shows them instantly instead of starting from a loading skeleton.
 *
 * @param accounts - list of accounts to fetch operations related to
 * @param isEnabled - whether to fetch operations or not
 * @returns
 *   operations - operations ordered by id in descending order
 *   isFirstLoad - true if the first load is in progress
 *   isLoading - true if the next page is being fetched
 *   hasMore - true if there are more operations to fetch
 *   loadMore - function to load more operations (older ones)
 */
export const useGetOperations = (accounts: Account[], isEnabled = true): UseGetOperationsResult => {
  const network = useSelectedNetwork();
  const dispatch = useAppDispatch();
  const refetchTrigger = useRefetchTrigger();
  const queryClient = useQueryClient();
  const handleError = useReactQueryErrorHandler();

  // sorted so the cache key doesn't depend on the order accounts were selected in
  const addresses = accounts.map(account => account.address.pkh).sort();
  const addressesKey = addresses.join(",");
  const canFetch = isEnabled && addresses.length > 0;
  const queryKey = useMemo(() => ["operations", network, addressesKey], [network, addressesKey]);

  const {
    isFetchingNextPage,
    data: operations,
    dataUpdatedAt,
    hasNextPage,
    isLoading,
    fetchNextPage,
    error,
  } = useInfiniteQuery({
    queryFn: ({ pageParam }: { pageParam: QueryParams }) =>
      fetchOperationsAndUpdateTokensInfo(dispatch, network, addresses, pageParam),
    queryKey,
    initialPageParam: {} as QueryParams,
    enabled: canFetch,
    retry: 3,
    retryDelay: retryCount => retryCount * 2000,
    gcTime: 5 * 60 * 1000,
    // freshness is handled by the BLOCK_TIME poll and the manual refresh below;
    // a regular refetch would reload every loaded page
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    notifyOnChangeProps: ["data", "error", "isLoading", "isFetchingNextPage"],
    // next page here means the older operations
    getNextPageParam: lastPage => {
      if (lastPage.length === 0) {
        return null;
      }

      const lastId = lastPage[lastPage.length - 1].id;
      return { lastId };
    },
    select: ({ pages }) =>
      filterDuplicatedTokenTransfers(
        [[...pages[0]].sort((a, b) => (a.id < b.id ? 1 : -1)), ...pages.slice(1)].flat()
      ),
  });

  handleError(error);

  const dataUpdatedAtRef = useRef(0);
  const isRefreshingRef = useRef(false);

  useEffect(() => {
    dataUpdatedAtRef.current = dataUpdatedAt;
  }, [dataUpdatedAt]);

  const refreshLatestOperations = useCallback(async () => {
    if (isRefreshingRef.current || !canFetch) {
      return;
    }

    const currentData = queryClient.getQueryData<InfiniteData<TzktCombinedOperation[], QueryParams>>(
      queryKey
    );

    if (!currentData) {
      return;
    }

    isRefreshingRef.current = true;

    try {
      const lastId = maxBy(currentData.pages.flat(), "id")?.id;
      const latestOperations = await fetchOperationsAndUpdateTokensInfo(
        dispatch,
        network,
        addressesKey.split(","),
        lastId ? { lastId, sort: "asc" as const } : {}
      );

      if (latestOperations.length === 0) {
        return;
      }

      queryClient.setQueryData<InfiniteData<TzktCombinedOperation[], QueryParams>>(
        queryKey,
        data => {
          if (!data) {
            return data;
          }

          const pages = mergeNewOperations(data.pages, latestOperations);
          return pages === data.pages ? data : { ...data, pages };
        }
      );
    } finally {
      isRefreshingRef.current = false;
    }
  }, [addressesKey, canFetch, dispatch, network, queryClient, queryKey]);

  useEffect(() => {
    if (!canFetch) {
      return;
    }

    const interval = setInterval(() => {
      void refreshLatestOperations();
    }, BLOCK_TIME);

    return () => clearInterval(interval);
  }, [canFetch, refreshLatestOperations]);

  // On mount show the cached operations right away and, if they are older than
  // a block, refresh the newest operations instead of refetching every loaded page.
  useEffect(() => {
    if (!canFetch || !dataUpdatedAtRef.current) {
      return;
    }

    if (Date.now() - dataUpdatedAtRef.current >= BLOCK_TIME) {
      void refreshLatestOperations();
    }
  }, [canFetch, refreshLatestOperations]);

  const lastRefetchTrigger = useRef(refetchTrigger);

  // The refresh button increments the store trigger: fetch the newest operations
  // so the operations already on screen are not cleared.
  useEffect(() => {
    if (!canFetch || lastRefetchTrigger.current === refetchTrigger) {
      return;
    }

    lastRefetchTrigger.current = refetchTrigger;
    void refreshLatestOperations();
  }, [canFetch, refetchTrigger, refreshLatestOperations]);

  return {
    hasMore: canFetch ? hasNextPage : false,
    operations: operations || [],
    isFirstLoad: canFetch ? isLoading : false,
    isLoading: canFetch ? isFetchingNextPage : false,
    loadMore: fetchNextPage,
  };
};

// there are two types of token transfers:
//   - initiated by our accounts. we obtain those through outgoing transactions
//   - initiated by other account. someone sent us a token or token contract owner decided to transfer someone's tokens to another account
//
// to get all of those we need to fetch transactions + their corresponding token transfers (by transaction id)
// and merge it with all token transfers related to our accounts (by destination AND source)
// TODO: Add tests
const fetchOperationsAndUpdateTokensInfo = async (
  dispatch: AppDispatch,
  network: Network,
  addresses: RawPkh[],
  options?: QueryParams
) => {
  const operations = await getCombinedOperations(addresses, network, options);

  const transactionIds = operations
    .filter(operation => operation.type === "transaction")
    .map(operation => operation.id);

  const tokenTransfersInitiatedByOwnedAccounts = await getRelatedTokenTransfers(
    transactionIds,
    network
  );

  const allTokenTransfersRelatedToOwnedAccounts = operations.filter(
    (operation): operation is TokenTransferOperation => operation.type === "token_transfer"
  );

  const allTokenTransfers = [
    ...tokenTransfersInitiatedByOwnedAccounts,
    ...allTokenTransfersRelatedToOwnedAccounts,
  ];

  dispatch(
    assetsActions.updateTokenTransfers({ network: network.name, transfers: allTokenTransfers })
  );
  dispatch(tokensActions.addTokens({ network, tokens: allTokenTransfers.map(t => t.token) }));
  return operations;
};

// when we fetch token transfers related to our accounts we might fetch
// the ones which are initiated by us and hence we get duplicates
export const filterDuplicatedTokenTransfers = (
  operations: TzktCombinedOperation[]
): TzktCombinedOperation[] => {
  const transactionIds = new Set(
    operations.filter(op => op.type !== "token_transfer").map(op => op.id)
  );

  return operations.filter(
    op => op.type !== "token_transfer" || !transactionIds.has(op.transactionId!)
  );
};
