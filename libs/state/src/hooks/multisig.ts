import { type Account } from "@amami/core";
import { type Multisig, type MultisigOperation } from "@amami/multisig";

import { useAppSelector } from "./useAppSelector";

export const useMultisigAccounts = () => useAppSelector(s => s.multisigs.items);

export const useGetPendingMultisigOperations = (): ((account: Multisig) => MultisigOperation[]) => {
  const pendingOperations = useAppSelector(s => s.multisigs.pendingOperations);

  return (account: Multisig) => {
    const pendings = pendingOperations[account.pendingOperationsBigmapId] ?? [];
    return [...pendings].sort((a, b) => Number(b.id) - Number(a.id));
  };
};

export const usePendingMultisigOperationCount = (account: Account | Multisig) =>
  useAppSelector(s =>
    "pendingOperationsBigmapId" in account
      ? (s.multisigs.pendingOperations[account.pendingOperationsBigmapId]?.length ?? 0)
      : 0
  );

export const useHasPendingMultisigOperations = (account: Account) =>
  usePendingMultisigOperationCount(account) > 0;
