import { type Account } from "@amami/core";
import { useGetOperations } from "@amami/data-polling";
import { useSelectedNetwork } from "@amami/state";
import { Separator } from "@amami/components";
import { type TzktCombinedOperation } from "@amami/tzkt";

import { NoOperations } from "../../components/NoItems";
import {
  OperationListSkeleton,
  OperationRows,
  OperationTileContext,
} from "../../components/OperationTile";
import { useProgressiveReveal } from "../../utils/useProgressiveReveal";

const PAGE_OPERATION_CONTEXT = { mode: "page" as const };
const INITIAL_VISIBLE_ROWS = 24;
const VISIBLE_ROWS_BATCH = 12;

export const OperationsList = ({ accounts }: { accounts: Account[] }) => {
  const { operations, hasMore, isLoading, isFirstLoad, loadMore } = useGetOperations(accounts);
  const network = useSelectedNetwork();
  // Reset the rendered rows and scroll position when the queried accounts or network change.
  const listKey = `${network.name}:${accounts.map(account => account.address.pkh).sort().join(",")}`;

  if (isFirstLoad) {
    return (
      <div className="flex-1 overflow-y-scroll pe-6 min-block-0">
        <div className="mbe-5 rounded-lg bg-gray-900 px-5 py-5">
          <OperationListSkeleton count={8} />
        </div>
      </div>
    );
  }

  if (operations.length === 0) {
    return <NoOperations size="lg" />;
  }

  return (
    <OperationsListContent
      hasMore={hasMore}
      isLoading={isLoading}
      key={listKey}
      loadMore={loadMore}
      operations={operations}
    />
  );
};

const OperationsListContent = ({
  hasMore,
  isLoading,
  loadMore,
  operations,
}: {
  hasMore: boolean;
  isLoading: boolean;
  loadMore: () => Promise<unknown>;
  operations: TzktCombinedOperation[];
}) => {
  const { containerProps, visibleCount } = useProgressiveReveal({
    batchSize: VISIBLE_ROWS_BATCH,
    initialCount: INITIAL_VISIBLE_ROWS,
    isLoading: hasMore ? isLoading : false,
    itemCount: operations.length,
    loadMore: hasMore ? loadMore : undefined,
  });

  return (
    <div
      {...containerProps}
      className="flex-1 animate-content-in overflow-y-scroll pe-6 min-block-0"
      data-testid="operations-list"
    >
      <div className="mbe-5 rounded-lg bg-gray-900 px-5 py-5">
        <OperationTileContext.Provider value={PAGE_OPERATION_CONTEXT}>
          <OperationRows mode="page" operations={operations.slice(0, visibleCount)} />
        </OperationTileContext.Provider>
        {isLoading && (
          <>
            <Separator className="mbs-5" />
            <OperationListSkeleton count={1} />
          </>
        )}
      </div>
    </div>
  );
};
