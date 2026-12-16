import {
  type Account,
  type MultisigAccount,
  type NativeMultisigAccount,
  type NativeMultisigPendingOperation,
  isNativeMultisigAccount,
} from "@amami/core";
import { type Multisig, type MultisigOperation } from "@amami/multisig";

import { useAppSelector } from "./useAppSelector";

export const useMultisigAccounts = () => useAppSelector(s => s.multisigs.items);

type AnyMultisig = MultisigAccount | NativeMultisigAccount | Multisig;

export const useGetPendingMultisigOperations = (): ((
  account: AnyMultisig
) => MultisigOperation[]) => {
  const pendingOperations = useAppSelector(s => s.multisigs.pendingOperations);

  return account => {
    if (!("pendingOperationsBigmapId" in account)) {
      return [];
    }
    const pendings = pendingOperations[account.pendingOperationsBigmapId] ?? [];
    return [...pendings].sort((a, b) => Number(b.id) - Number(a.id));
  };
};

export const useGetNativePendingProposals = (): ((
  account: NativeMultisigAccount
) => NativeMultisigPendingOperation[]) => {
  const pendingProposals = useAppSelector(s => s.multisigs.pendingProposals);

  return account =>
    [...(pendingProposals[account.address.pkh] ?? [])].sort(
      (a, b) => b.createdAt - a.createdAt
    );
};

export const usePendingMultisigOperationCount = (account: Account | Multisig) =>
  useAppSelector(s => {
    if ("pendingOperationsBigmapId" in account) {
      return s.multisigs.pendingOperations[account.pendingOperationsBigmapId]?.length ?? 0;
    }
    if ("type" in account && isNativeMultisigAccount(account)) {
      return s.multisigs.pendingProposals[account.address.pkh]?.length ?? 0;
    }
    return 0;
  });

export const useHasPendingMultisigOperations = (account: Account) =>
  usePendingMultisigOperationCount(account) > 0;
