import { Button } from "@amami/components";
import { Children, type PropsWithChildren, type ReactNode } from "react";

/**
 * Rewards list with its own empty state, optional header and "show more"
 * button.
 */
export const RewardsList = ({
  header,
  emptyMessage,
  hasMore,
  isLoadingMore,
  loadMore,
  testId,
  children,
}: PropsWithChildren<{
  header?: ReactNode;
  emptyMessage: string;
  hasMore: boolean;
  isLoadingMore: boolean;
  loadMore: () => Promise<unknown>;
  testId: string;
}>) => {
  const hasItems = Children.count(children) > 0;

  return (
    <div className="flex flex-col" data-testid={testId}>
      {(header || hasMore) && (
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs text-gray-450">{header}</div>
          {hasMore && (
            <Button
              className="p-0!"
              disabled={isLoadingMore}
              onClick={() => void loadMore()}
              size="sm"
              variant="CTAWithIcon"
            >
              <p className="text-sm">Show more</p>
            </Button>
          )}
        </div>
      )}
      {hasItems ? (
        <div className="flex flex-col">{children}</div>
      ) : (
        <p className="py-2 text-sm text-gray-450">{emptyMessage}</p>
      )}
    </div>
  );
};
