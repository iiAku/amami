import { type Action, combineReducers } from "@reduxjs/toolkit";
import { type Storage, persistReducer } from "redux-persist";
import createWebStorage from "redux-persist/lib/storage/createWebStorage";
import { encryptTransform } from "redux-persist-transform-encrypt";

import { createAsyncMigrate } from "./createAsyncMigrate";
import { VERSION, accountsMigrations, mainStoreMigrations } from "./migrations";
import { wcSlice } from "./slices";
import { accountsSlice } from "./slices/accounts/accounts";
import { assetsSlice } from "./slices/assets";
import { batchesSlice } from "./slices/batches";
import { beaconSlice } from "./slices/beacon";
import { contactsSlice } from "./slices/contacts";
import { errorsSlice } from "./slices/errors";
import { multisigsSlice } from "./slices/multisigs";
import { networksSlice } from "./slices/networks";
import { protocolSettingsSlice } from "./slices/protocolSettings";
import { sessionSlice } from "./slices/session";
import { settingsSlice } from "./slices/settings";
import { tokensSlice } from "./slices/tokens";

let TEST_STORAGE: Storage | undefined;

const getTestStorage = () => {
  if (process.env.NODE_ENV !== "test") {
    return;
  }
  if (!TEST_STORAGE) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    TEST_STORAGE = require("redux-persist/lib/storage");
  }
  return TEST_STORAGE && "default" in TEST_STORAGE
    ? (TEST_STORAGE.default as Storage)
    : TEST_STORAGE;
};

const makeRootReducers = () => ({
  accounts: accountsSlice.reducer,
  assets: assetsSlice.reducer,
  batches: batchesSlice.reducer,
  beacon: beaconSlice.reducer,
  walletconnect: wcSlice.reducer,
  contacts: contactsSlice.reducer,
  errors: errorsSlice.reducer,
  multisigs: multisigsSlice.reducer,
  networks: networksSlice.reducer,
  protocolSettings: protocolSettingsSlice.reducer,
  tokens: tokensSlice.reducer,
  session: sessionSlice.reducer,
  settings: settingsSlice.reducer,
});

export const makeReducer = () => {
  const appReducer = combineReducers(makeRootReducers());

  return (state: any, action: Action) => {
    if (action.type === "RESET_ALL") {
      state = undefined;
    }
    return appReducer(state, action);
  };
};

export const makePersistConfigs = (storage_: Storage | undefined, password?: string) => {
  const storage = storage_ || getTestStorage() || createWebStorage("local");

  const rootTransforms = password
    ? [
      encryptTransform(
        {
          secretKey: password,
          onError: error => {
            console.error("Error encrypting root state:", error);
          },
        },
        { whitelist: ["contacts", "batches", "multisigs", "networks"] }
      ),
    ]
    : undefined;

  const accountsTransforms = password
    ? [
      encryptTransform(
        {
          secretKey: password,
          onError: error => {
            console.error("Error encrypting accounts state:", error);
          },
        },
        { blacklist: ["seedPhrases", "secretKeys"] }
      ),
    ]
    : undefined;

  const rootPersistConfig = {
    key: "root",
    version: VERSION,
    storage,
    blacklist: ["accounts", "assets", "tokens", "protocolSettings", "session"],
    migrate: createAsyncMigrate(mainStoreMigrations, { debug: false }),
    transforms: rootTransforms,
  };

  const accountsPersistConfig = {
    key: "accounts",
    version: VERSION,
    storage,
    migrate: createAsyncMigrate(accountsMigrations, { debug: false }),
    blacklist: ["password"],
    transforms: accountsTransforms,
  };

  return { rootPersistConfig, accountsPersistConfig };
};

export const makePersistedReducer = (storage_?: Storage) => {
  const { rootPersistConfig, accountsPersistConfig } = makePersistConfigs(storage_);
  const rootReducers = combineReducers({
    ...makeRootReducers(),
    accounts: persistReducer(accountsPersistConfig, accountsSlice.reducer),
  });

  return persistReducer<ReturnType<typeof rootReducers>>(rootPersistConfig, rootReducers);
};
