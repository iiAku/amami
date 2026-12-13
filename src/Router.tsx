/* istanbul ignore file */
import { DynamicModalProvider } from "@amami/components";
import {
  WalletClient,
  useImplicitAccounts,
  useResetBeaconConnections,
} from "@amami/state";
import { noop } from "@amami/utils";
import { useEffect } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router";

import { DataPolling } from "./components/DataPolling/DataPolling";
import { Loader } from "./components/Loader/Loader";
import { WindowDragRegion } from "./components/WindowDragRegion";
import { ObjktLogosProvider } from "./providers/ObjktLogosProvider";
import { BeaconProvider } from "./utils/beacon/BeaconProvider";
import { useDeeplinkHandler } from "./utils/useDeeplinkHandler";
import { useLegacyMigration } from "./utils/useLegacyMigration";
import { AddressBookView } from "./views/addressBook/AddressBookView";
import { AppLayout } from "./views/AppLayout";
import { BatchPage } from "./views/batch/BatchPage";
import { HelpView } from "./views/help/HelpView";
import { HomeView } from "./views/home/HomeView";
import { NFTsView } from "./views/nfts/NftsView";
import { OperationsView } from "./views/operations/OperationsView";
import { RewardsView } from "./views/rewards/RewardsView";
import { SettingsView } from "./views/settings/SettingsView";
import { TokensPage } from "./views/tokens/TokensPage";
import { WelcomeScreen } from "./WelcomeScreen";

// Hash router is required for electron prod build:
// https://stackoverflow.com/a/75648956/6797267

const APP_ROUTES = (
  <Route element={<AppLayout />}>
    <Route element={<HomeView />} path="/home/:ownerPkh?/:nftId?" />
    <Route element={<NFTsView />} path="/nfts" />
    <Route element={<OperationsView />} path="/operations" />
    <Route element={<RewardsView />} path="/rewards" />
    <Route element={<TokensPage />} path="/tokens" />
    <Route element={<AddressBookView />} path="/address-book" />
    <Route element={<SettingsView />} path="/settings" />
    <Route element={<HelpView />} path="/help" />
    <Route element={<BatchPage />} path="/batch" />
  </Route>
);

export const Router = () => {
  useDeeplinkHandler();
  const isLoggedIn = useImplicitAccounts().length > 0;

  return (
    <>
      <WindowDragRegion />
      {isLoggedIn ? <LoggedInRouter /> : <LoggedOutRouter />}
    </>
  );
};

const LoggedInRouter = () => (
  <>
    <DataPolling />
    <HashRouter>
      <ObjktLogosProvider>
        <DynamicModalProvider>
          <LoggedInContent />
        </DynamicModalProvider>
      </ObjktLogosProvider>
    </HashRouter>
  </>
);

const LoggedInContent = () => (
  <BeaconProvider>
    <Routes>
      {APP_ROUTES}
      <Route element={<Navigate to="/home" />} path="/*" />
    </Routes>
  </BeaconProvider>
);

const LoggedOutRouter = () => {
  const resetBeaconConnections = useResetBeaconConnections();
  const { state: migrationState, retry: retryMigration } = useLegacyMigration();

  useEffect(() => {
    WalletClient.destroy().then(resetBeaconConnections).catch(noop);
  }, [resetBeaconConnections]);

  if (migrationState.status === "checking") {
    return <Loader />;
  }

  return (
    <HashRouter>
      <Routes>
        <Route element={<Navigate to="/welcome" />} path="/*" />
        <Route
          element={
            <WelcomeScreen
              migrationError={
                migrationState.status === "error" ? migrationState.message : undefined
              }
              onRetryMigration={migrationState.status === "error" ? retryMigration : undefined}
            />
          }
          path="/welcome"
        />
      </Routes>
    </HashRouter>
  );
};
