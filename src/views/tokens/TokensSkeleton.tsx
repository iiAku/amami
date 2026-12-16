import { Skeleton, cn } from "@amami/components";

const ROWS_PER_CARD = 2;

export const TokensSkeleton = ({ count }: { count: number }) => (
  <div aria-label="Loading tokens" data-testid="tokens-skeleton" role="status">
    {Array.from({ length: count }, (_, card) => (
      <div className="mbe-4 overflow-hidden rounded-lg bg-gray-900" key={card}>
        <div className="flex items-center px-4 py-4 min-block-20">
          <Skeleton className="rounded-full block-9.5 inline-9.5" />
          <div className="m-4 flex flex-col gap-2">
            <Skeleton className="rounded-sm block-4 inline-40" />
            <Skeleton className="rounded-sm block-3 inline-24" />
          </div>
          <Skeleton className="ms-auto rounded-sm block-4 inline-20" />
        </div>
        {Array.from({ length: ROWS_PER_CARD }, (_, row) => (
          <div
            className={cn(
              "flex items-center",
              "border-be border-gray-700",
              "px-4 py-4"
            )}
            key={row}
          >
            <Skeleton className="rounded-sm block-9.5 inline-9.5" />
            <Skeleton className="ms-4 rounded-sm block-4 inline-30" />
            <Skeleton className="ms-auto rounded-sm block-4 inline-25" />
            <Skeleton className="ms-10 rounded-sm block-4 inline-15" />
          </div>
        ))}
      </div>
    ))}
  </div>
);
