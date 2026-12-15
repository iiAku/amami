import { type Account } from "@amami/core";
import { type Action, type ThunkAction } from "@reduxjs/toolkit";

import { getUsedLabels } from "../hooks/labels";
import { accountsActions, multisigsActions } from "../slices";
import { type RootState } from "../store";

export const renameAccount =
  (account: Account, newName: string): ThunkAction<void, RootState, unknown, Action> =>
    (dispatch, getState) => {
      const { accounts, multisigs, contacts } = getState();

      const isMultisig = account.type === "multisig";

      const usedLabels = getUsedLabels({
        accountLabels: accounts.items.map(account => account.label),
        multisigLabels: [
          ...multisigs.items.map(multisig => multisig.label),
          ...Object.values(multisigs.labelsMap),
        ],
        contactNames: Object.values(contacts).map(contact => contact.name),
      });

      if (usedLabels.includes(newName)) {
        return;
      }

      if (isMultisig) {
        dispatch(multisigsActions.setName({ newName, account }));
      } else {
        dispatch(accountsActions.renameAccount({ newName, account }));
      }
    };
