import { type ComponentProps } from "react";
import { type ImplicitAccount } from "@amami/core";
import {
  useAccountPendingUnstakeRequests,
  useAccountTotalFinalizableUnstakeAmount,
} from "@amami/state";
import { Capsule, cn } from "@amami/components";

import { FinalizableUnstakeRequest } from "./FinalizableUnstakeRequest";
import { PendingUnstakeRequest } from "./PendingUnstakeRequest";

/**
 * Component that displays the pending unstake requests for an account
 * It combines all finalizable requests into one and displays them as a single request at the top
 *
 * If there are no pending unstake requests, it returns null
 *
 * @param account - account to display the pending unstake requests for
 */
//TODO: test
export const PendingUnstakeRequests = ({
  account,
  className,
  ...props
}: { account: ImplicitAccount } & ComponentProps<"div">) => {
  const pendingUnstakeRequests = useAccountPendingUnstakeRequests(account.address.pkh);
  const totalFinalizableAmount = useAccountTotalFinalizableUnstakeAmount(account.address.pkh);

  const totalOperationsCount =
    pendingUnstakeRequests.length + (totalFinalizableAmount.eq(0) ? 0 : 1);

  if (!totalOperationsCount) {
    return null;
  }

  return (
    <div {...props} className={cn("flex flex-col inline-full", className)}>
      <div className="flex items-center justify-between mbe-1">
        <h2 className="font-mono text-xs tracking-wide text-gray-400 uppercase">
          Pending Unstake
        </h2>
        <Capsule className="rounded-md bg-gray-800 px-2 py-0.5 text-gray-300">
          {totalOperationsCount}
        </Capsule>
      </div>
      <div className="flex flex-col">
        <FinalizableUnstakeRequest account={account} />
        {pendingUnstakeRequests.map(request => (
          <PendingUnstakeRequest key={request.cycle} request={request} />
        ))}
      </div>
    </div>
  );
};
