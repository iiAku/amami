import { Skeleton } from "@amami/components";

export const RewardsSkeleton = ({ count = 3 }: { count?: number }) => (
  <div
    aria-label="Loading rewards"
    className="flex flex-col gap-2"
    data-testid="rewards-skeleton"
    role="status"
  >
    {Array.from({ length: count }, (_, index) => (
      <div className="flex items-center justify-between" key={index}>
        <Skeleton className="rounded-sm block-4 inline-16" />
        <Skeleton className="rounded-sm block-4 inline-12" />
      </div>
    ))}
  </div>
);
