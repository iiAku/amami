import { Capsule } from "@amami/components";

import { type ReactNode } from "react";

export const MultisigPendingCard = ({
  id,
  statusLabel = "Approved",
  countLabel,
  countTestId = "approved-approvals-count",
  summary,
  children,
  testId = `multisig-pending-operation-${id}`,
}: {
  id: string;
  statusLabel?: string;
  countLabel: string;
  countTestId?: string;
  summary: ReactNode;
  children: ReactNode;
  testId?: string;
}) => (
  <section
    className="
      border-be border-gray-800 pbe-5
      last:border-transparent
    "
    data-testid={testId}
  >
    <div className="mbe-2 flex items-center justify-between gap-3">
      <h2 className="font-mono text-xs tracking-wide text-gray-400 uppercase">
        Pending #{id}
      </h2>
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-gray-450">{statusLabel}</span>
        <Capsule
          className="rounded-md bg-gray-800 px-2 py-0.5 text-gray-300"
          data-testid={countTestId}
        >
          {countLabel}
        </Capsule>
      </div>
    </div>
    {summary}
    <div className="mbs-2 flex flex-col">{children}</div>
  </section>
);
