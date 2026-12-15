import { type Multisig } from "@amami/multisig";
import { type Action, type ThunkAction } from "@reduxjs/toolkit";

import { multisigsActions } from "../slices";
import { type RootState } from "../store";

export const syncMultisigs =
  (multisigs: Multisig[]): ThunkAction<void, RootState, unknown, Action> =>
    (dispatch, getState) => {
      const { accounts, contacts } = getState();
      const reservedLabels = [
        ...accounts.items.map(account => account.label),
        ...Object.values(contacts).map(contact => contact.name),
      ];

      dispatch(multisigsActions.setMultisigs({ multisigs, reservedLabels }));
    };
