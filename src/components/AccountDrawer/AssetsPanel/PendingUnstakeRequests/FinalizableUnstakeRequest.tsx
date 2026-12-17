import { type ComponentProps } from "react";
import { Button, useDynamicModalActions } from "@amami/components";
import { type ImplicitAccount, estimate, makeAccountOperations } from "@amami/core";
import {
  useAccountTotalFinalizableUnstakeAmount,
  useAsyncActionHandler,
  useSelectedNetwork,
} from "@amami/state";
import { prettyTezAmount } from "@amami/tezos";

import { SignPage } from "../../../SendFlow/FinalizeUnstake/SignPage";
import {
  NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT,
  useNativeMultisigNeedsProof,
  useNativeMultisigRevealGuard,
} from "../../../SendFlow/Multisig/useNativeMultisigRevealGuard";

/**
 * Component that displays a consolidated finalizable unstake request for an account
 *
 * If there are no finalizable unstake requests, it returns null
 *
 * @param account - account to display the finalizable unstake request for
 */
// TODO: test
export const FinalizableUnstakeRequest = ({
  account,
  ...props
}: { account: ImplicitAccount } & ComponentProps<"div">) => {
  const { openWith } = useDynamicModalActions();
  const { run: runNativeMultisigAction } = useNativeMultisigRevealGuard();
  const nativeNeedsProof = useNativeMultisigNeedsProof(account);
  const { handleAsyncAction, isLoading } = useAsyncActionHandler();
  const network = useSelectedNetwork();
  const totalFinalizableAmount = useAccountTotalFinalizableUnstakeAmount(account.address.pkh);

  if (totalFinalizableAmount.eq(0)) {
    return null;
  }

  const onFinalize = () =>
    runNativeMultisigAction(account, () =>
      handleAsyncAction(async () => {
        const accountOperations = makeAccountOperations(account, account, [
          { type: "finalize_unstake", sender: account.address },
        ]);
        const estimatedOperations = await estimate(accountOperations, network);

        return openWith(
          <SignPage
            data={{ finalizableAmount: totalFinalizableAmount }}
            mode="single"
            operations={estimatedOperations}
          />
        );
      })
    );

  return (
    <div {...props} className="
      flex items-center justify-between gap-3 border-be border-gray-800 py-3
      last:border-transparent
    ">
      <div className="flex items-center gap-3 min-inline-0">
        <span className="font-mono text-sm text-gray-200">
          {prettyTezAmount(totalFinalizableAmount)}
        </span>
        <span className="text-xs text-green">Ready to be finalized</span>
      </div>
      <Button
        disabled={nativeNeedsProof}
        loading={isLoading}
        onClick={() => void onFinalize()}
        size="sm"
        title={nativeNeedsProof ? NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT : undefined}
      >
        Finalize
      </Button>
    </div>
  );
};
