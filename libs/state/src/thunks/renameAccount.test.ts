import { type MultisigAccount, mockContractContact, mockMnemonicAccount } from "@amami/core";
import { multisigsFixture } from "@amami/multisig";

import { renameAccount } from "./renameAccount";
import { contactsActions, multisigsActions } from "../slices";
import { type AmamiStore, makeStore } from "../store";
import { addTestAccount } from "../testUtils";

let store: AmamiStore;
beforeEach(() => {
  store = makeStore();
  [mockMnemonicAccount(0), mockMnemonicAccount(1), ...multisigsFixture].forEach(account =>
    addTestAccount(store, account)
  );
});

describe("renameAccount", () => {
  describe("validation", () => {
    it("does nothing for existing account name", () => {
      store.dispatch(renameAccount(mockMnemonicAccount(0), mockMnemonicAccount(1).label));

      expect(store.getState().accounts.items).toEqual([
        mockMnemonicAccount(0),
        mockMnemonicAccount(1),
      ]);
      expect(store.getState().multisigs.items).toEqual(
        multisigsFixture.map((multisig, i) => ({
          ...multisig,
          label: `Multisig Account ${i}`,
          type: "multisig",
        }))
      );
    });

    it("does nothing for existing contact name", () => {
      store.dispatch(contactsActions.upsert({ name: "contact name", pkh: "pkh" }));

      store.dispatch(renameAccount(mockMnemonicAccount(0), "contact name"));

      expect(store.getState().accounts.items).toEqual([
        mockMnemonicAccount(0),
        mockMnemonicAccount(1),
      ]);
      expect(store.getState().multisigs.items).toEqual(
        multisigsFixture.map((multisig, i) => ({
          ...multisig,
          label: `Multisig Account ${i}`,
          type: "multisig",
        }))
      );
    });

    it("does nothing for a multisig label stored only in labelsMap", () => {
      store.dispatch(
        multisigsActions.addMultisigLabel({
          pkh: multisigsFixture[0].address.pkh,
          label: "pending name",
        })
      );

      store.dispatch(renameAccount(mockMnemonicAccount(0), "pending name"));

      expect(store.getState().accounts.items).toEqual([
        mockMnemonicAccount(0),
        mockMnemonicAccount(1),
      ]);
    });

    it("checks contact names", () => {
      store.dispatch(contactsActions.upsert(mockContractContact(0, "contact name")));

      store.dispatch(renameAccount(mockMnemonicAccount(0), "contact name"));

      expect(store.getState().accounts.items).toEqual([
        mockMnemonicAccount(0),
        mockMnemonicAccount(1),
      ]);
      expect(store.getState().multisigs.items).toEqual(
        multisigsFixture.map((multisig, i) => ({
          ...multisig,
          label: `Multisig Account ${i}`,
          type: "multisig",
        }))
      );
    });
  });

  describe("store", () => {
    it("updates implicit account name", () => {
      store.dispatch(renameAccount(mockMnemonicAccount(0), "new name"));

      expect(store.getState().accounts.items).toEqual([
        mockMnemonicAccount(0, { label: "new name" }),
        mockMnemonicAccount(1),
      ]);
    });

    it("updates multisig account name", () => {
      const multisigAccount: MultisigAccount = {
        ...multisigsFixture[0],
        label: `Multisig Account ${0}`,
        type: "multisig",
      };

      store.dispatch(renameAccount(multisigAccount, "new name"));

      expect(store.getState().multisigs.items).toEqual(
        multisigsFixture.map((multisig, i) => ({
          ...multisig,
          label: i === 0 ? "new name" : `Multisig Account ${i}`,
          type: "multisig",
        }))
      );
      expect(store.getState().multisigs.labelsMap[multisigAccount.address.pkh]).toEqual(
        "new name"
      );
    });
  });
});
