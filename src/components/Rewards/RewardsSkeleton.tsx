import { Skeleton } from "@amami/components";

import { RewardRow } from "./RewardRow";

/**
 * Placeholder that mirrors a rewards list: one icon tile, two lines of text and
 * the amount on the right, with the same separators as the real rows.
 */
export const RewardsSkeleton = ({ count = 3 }: { count?: number }) => (
  <div
    aria-label="Loading rewards"
    className="flex flex-col"
    data-testid="rewards-skeleton"
    role="status"
  >
    {Array.from({ length: count }, (_, index) => (
      <RewardRow
        icon={<Skeleton className="rounded-sm block-5 inline-5" />}
        key={index}
        testId={`reward-skeleton-${index}`}
      >
        <div className="flex flex-1 items-center justify-between gap-3">
          <div className="flex flex-col gap-2">
            <Skeleton className="rounded-sm block-4 inline-16" />
            <Skeleton className="rounded-sm block-3.75 inline-24" />
          </div>
          <Skeleton className="rounded-sm block-4 inline-12" />
        </div>
      </RewardRow>
    ))}
  </div>
);
