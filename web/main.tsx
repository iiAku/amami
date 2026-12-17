import "../src/fonts";
import "../src/index.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";

import { DownloadsView } from "../src/views/web-landing/downloads-page/DownloadsView";
import { DOWNLOADS_PATH } from "../src/views/web-landing/downloads-page/constants";
import { CurveView } from "../src/views/guides/CurveView";
import { DerivationPathView } from "../src/views/guides/DerivationPathView";
import {
  CURVE_PATH,
  DERIVATION_PATH_PATH,
  MULTISIG_COMPARISON_PATH,
  MULTISIG_TUTORIAL_PATH,
  TZ4_PATH,
} from "../src/views/guides/constants";
import { MultisigComparisonView } from "../src/views/guides/MultisigComparisonView";
import { MultisigTutorialView } from "../src/views/guides/MultisigTutorialView";
import { Tz4View } from "../src/views/guides/Tz4View";
import { LandingView } from "../src/views/web-landing/LandingView";
import { PrivacyView } from "../src/views/legal/PrivacyView";
import { TermsView } from "../src/views/legal/TermsView";
import { CsvSpecsView } from "../src/views/specs/CsvSpecsView";
import { CSV_SPECS_PATH } from "../src/views/specs/constants";
import { useRouteMetadata } from "./route-metadata";

const root = createRoot(document.getElementById("root") as HTMLElement);

const App = () => {
  useRouteMetadata();

  return (
    <Routes>
      <Route element={<LandingView />} path="/" />
      <Route element={<DownloadsView />} path={DOWNLOADS_PATH} />
      <Route element={<DerivationPathView />} path={DERIVATION_PATH_PATH} />
      <Route element={<CurveView />} path={CURVE_PATH} />
      <Route element={<Tz4View />} path={TZ4_PATH} />
      <Route element={<MultisigComparisonView />} path={MULTISIG_COMPARISON_PATH} />
      <Route element={<MultisigTutorialView />} path={MULTISIG_TUTORIAL_PATH} />
      <Route element={<TermsView />} path="/tos" />
      <Route element={<PrivacyView />} path="/privacypolicy" />
      <Route element={<CsvSpecsView />} path={CSV_SPECS_PATH} />
      <Route element={<Navigate replace to="/" />} path="*" />
    </Routes>
  );
};

root.render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
