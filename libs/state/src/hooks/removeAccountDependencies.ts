import {
  type Account,
  type ImplicitAccount,
  type NativeMultisigAccount,
  isNativeMultisigAccount,
} from "@amami/core";

import { useRemoveBeaconPeersByAccounts } from "./beacon";
import { useCurrentAccount, useImplicitAccounts } from "./getAccountData";
import { useMultisigAccounts } from "./multisig";
import { useAppDispatch } from "./useAppDispatch";
import { useVisibleImplicitAccounts } from "./visibleAccounts";
import {
  accountsActions,
  assetsActions,
  batchesActions,
  beaconActions,
  multisigsActions,
} from "../slices";

/**
 * Hook for cleaning up data related to deleted accounts.
 *
 * Removes
 *   - deleted accounts dependencies
 *   - obsolete multisigs and their dependencies
 */
export const useRemoveDependenciesAndMultisigs = () => {
  const dispatch = useAppDispatch();
  const getMultisigsToRemove = useGetMultisigsToRemove();
  const removeAccountsDependencies = useRemoveAccountsDependencies();

  return (accountsToRemove: ImplicitAccount[]) => {
    const multisigsToRemove = getMultisigsToRemove(accountsToRemove);

    removeAccountsDependencies([...accountsToRemove, ...multisigsToRemove]);

    dispatch(multisigsActions.removeMultisigsData(multisigsToRemove.map(m => m.address.pkh)));
  };
};

/**
 * Removes a native multisig account and every locally stored dependency
 * (batches, assets, peers, connections, hidden state and pending proposals).
 */
export const useRemoveNativeMultisigAccount = () => {
  const dispatch = useAppDispatch();
  const removeAccountsDependencies = useRemoveAccountsDependencies();

  return (account: NativeMultisigAccount) => {
    removeAccountsDependencies([account]);
    dispatch(multisigsActions.removeMultisigsData([account.address.pkh]));
  };
};

/**
 * Hook for removing stored accounts' data.
 *
 * That means:
 * - removing all batches related to the given accounts
 * - removing all peers related to the given accounts
 * - balances of the given accounts
 */
const useRemoveAccountsDependencies = () => {
  const dispatch = useAppDispatch();
  const removePeersByAccounts = useRemoveBeaconPeersByAccounts();
  const currentAccount = useCurrentAccount();
  const implicitAccounts = useVisibleImplicitAccounts();

  return (accounts: Account[]) => {
    const pkhs = accounts.map(account => account.address.pkh);
    dispatch(batchesActions.removeByAccounts(pkhs));
    void removePeersByAccounts(pkhs);
    dispatch(beaconActions.removeConnections(pkhs));
    dispatch(accountsActions.removeHiddenAccounts(pkhs));
    dispatch(assetsActions.removeAccountsData(pkhs));

    if (!accounts.find(acc => acc.address.pkh === currentAccount?.address.pkh)) {
      return;
    }

    const remainingAccount = implicitAccounts.find(account => !pkhs.includes(account.address.pkh));

    dispatch(accountsActions.setCurrent(remainingAccount?.address.pkh));
  };
};

/**
 * Hook for getting obsolete multisigs.
 *
 * I. e. multisigs for which all signer accounts were removed.
 *
 * Hook checks currently stored implicit accounts, but ignores deletedAccounts.
 */
const useGetMultisigsToRemove = () => {
  const implicit = useImplicitAccounts();
  const multisig = useMultisigAccounts();

  return (accountsToRemove: ImplicitAccount[]) => {
    const deletedPkhs = accountsToRemove.map(account => account.address.pkh);
    const remainingPkhs = implicit
      .map(account => account.address.pkh)
      .filter(address => !deletedPkhs.includes(address));
    return multisig.filter(multisig => {
      if (isNativeMultisigAccount(multisig)) {
        const removedLocalSigner = multisig.signers.some(signer =>
          deletedPkhs.includes(signer.pkh)
        );
        return (
          removedLocalSigner &&
          !multisig.signers.some(signer => remainingPkhs.includes(signer.pkh))
        );
      }
      return !multisig.signers.some(signer => remainingPkhs.includes(signer.pkh));
    });
  };
};
