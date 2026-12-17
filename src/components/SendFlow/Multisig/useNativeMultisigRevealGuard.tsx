import { useDynamicModalActions } from "@amami/components";
import { type Account, isNativeMultisigAccount } from "@amami/core";
import { useSelectedNetwork } from "@amami/state";
import { isAccountRevealedOnChain } from "@amami/tezos";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useToast } from "../../../hooks/useToast";
import { NativeMultisigSetupWizardModal } from "./Wizard/NativeMultisigSetupWizardModal";

export const NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT =
  "Complete the multisig setup before sending operations.";

const getRevealedQueryKey = (
  network: { name: string; rpcUrl: string },
  pkh: string
) => ["nativeMultisigRevealed", network.name, network.rpcUrl, pkh] as const;

export const useNativeMultisigNeedsProof = (account?: Account) => {
  const network = useSelectedNetwork();
  const pkh = account?.address.pkh ?? "";
  const missingLocalProof = !!account && isNativeMultisigAccount(account) && !account.proof;
  const query = useQuery({
    queryKey: getRevealedQueryKey(network, pkh),
    queryFn: () => isAccountRevealedOnChain(pkh, network),
    enabled: missingLocalProof,
    staleTime: 60_000,
    retry: false,
  });

  return missingLocalProof && !query.isPending && query.data !== true;
};

export const useNativeMultisigRevealGuard = () => {
  const network = useSelectedNetwork();
  const queryClient = useQueryClient();
  const { openWith } = useDynamicModalActions();
  const toast = useToast();

  const canOperate = async (account: Account): Promise<boolean> => {
    if (!isNativeMultisigAccount(account) || account.proof) {
      return true;
    }

    const revealedOnChain = await queryClient
      .query({
        queryKey: getRevealedQueryKey(network, account.address.pkh),
        queryFn: () => isAccountRevealedOnChain(account.address.pkh, network),
        staleTime: 60_000,
      })
      .catch(() => false);

    if (revealedOnChain) {
      return true;
    }

    toast({
      title: "Reveal required",
      description: NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT,
      status: "info",
    });
    await openWith(
      <NativeMultisigSetupWizardModal initialAccount={account} />,
      { size: "md" }
    );
    return false;
  };

  const run = async (account: Account, action: () => void | Promise<void>) => {
    if (await canOperate(account)) {
      await action();
    }
  };

  return { canOperate, run };
};
