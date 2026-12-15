import "../src/fonts";
import "../src/index.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";

import { DerivationPathView } from "../src/views/guides/DerivationPathView";
import { DERIVATION_PATH_PATH } from "../src/views/guides/constants";
import { LandingView } from "../src/views/landing/LandingView";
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
      <Route element={<DerivationPathView />} path={DERIVATION_PATH_PATH} />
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
