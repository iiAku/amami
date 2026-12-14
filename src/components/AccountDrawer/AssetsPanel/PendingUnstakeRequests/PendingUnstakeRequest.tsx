import { type ComponentProps } from "react";
import { useGetFirstFinalizableCycle, useSelectedNetwork } from "@amami/state";
import { prettyTezAmount } from "@amami/tezos";
import { type RawTzktUnstakeRequest } from "@amami/tzkt";

import { HourglassIcon } from "../../../../assets/icons";
import { safeExternalHref } from "../../../../utils/safe-external-href";

/**
 * @param account - account to display the pending unstake request for
 * @param request - the unstake request to display (it should not be finalizable yet)
 */
// TODO: test
export const PendingUnstakeRequest = ({
  request,
  ...props
}: { request: Omit<RawTzktUnstakeRequest, "staker"> } & ComponentProps<"div">) => {
  const firstFinalizableCycle = useGetFirstFinalizableCycle()(request.cycle);
  const { tzktExplorerUrl } = useSelectedNetwork();

  return (
    <div {...props} className="
      flex items-center justify-between gap-3 border-be border-gray-800 py-3
      last:border-transparent
    ">
      <div className="flex items-center gap-3 min-inline-0">
        <span className="font-mono text-sm text-gray-200">
          {prettyTezAmount(request.amount)}
        </span>
        <span className="text-xs text-gray-450">cycle {request.cycle}</span>
      </div>
      <div className="flex shrink-0 items-center gap-1.5 text-xs text-gray-450">
        <span>
          Ready in cycle{" "}
          <a
            className="text-green hover:text-green-light"
            href={safeExternalHref(`${tzktExplorerUrl}/cycles`)}
            rel="noopener noreferrer"
            target="_blank"
          >
            {firstFinalizableCycle}
          </a>
        </span>
        <HourglassIcon className="stroke-orange block-3.5 inline-3.5" />
      </div>
    </div>
  );
};
