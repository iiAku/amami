import { configureStore } from "@reduxjs/toolkit";
import { type Storage } from "redux-persist";

import { makePersistedReducer, makeReducer } from "./reducer";

// Create initial store without persistence
export const makeStore = () => {
  const rootReducer = makeReducer();

  return configureStore({
    reducer: rootReducer,
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({
        serializableCheck: {
          // Needed to remove warning
          // https://github.com/rt2zz/redux-persist/issues/988#issuecomment-552242978
          ignoredActions: [
            "persist/FLUSH",
            "persist/REHYDRATE",
            "persist/PAUSE",
            "persist/PERSIST",
            "persist/PURGE",
            "persist/REGISTER",
          ],
        },
      }),
  });
};

// Create a store that rehydrates persisted wallet data on startup
export const makePersistedStore = (storage?: Storage) =>
  configureStore({
    reducer: makePersistedReducer(storage),
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({
        serializableCheck: {
          // Needed to remove warning
          // https://github.com/rt2zz/redux-persist/issues/988#issuecomment-552242978
          ignoredActions: [
            "persist/FLUSH",
            "persist/REHYDRATE",
            "persist/PAUSE",
            "persist/PERSIST",
            "persist/PURGE",
            "persist/REGISTER",
          ],
        },
      }),
  });

export type AmamiStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AmamiStore["getState"]>;
export type AppDispatch = AmamiStore["dispatch"];
