import { Children, type PropsWithChildren, type ReactNode } from "react";

/** Rewards list with an optional header and its own empty state. */
export const RewardsList = ({
  header,
  emptyMessage,
  testId,
  children,
}: PropsWithChildren<{
  header?: ReactNode;
  emptyMessage: string;
  testId: string;
}>) => {
  const hasItems = Children.count(children) > 0;

  return (
    <div className="flex flex-col" data-testid={testId}>
      {header && <div className="text-xs text-gray-450">{header}</div>}
      {hasItems ? (
        <div className="flex flex-col">{children}</div>
      ) : (
        <p className="pbs-2 pbe-4 text-sm text-gray-450">{emptyMessage}</p>
      )}
    </div>
  );
};
