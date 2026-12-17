import { useEffect } from "react";
import { useLocation } from "react-router";

import { DOWNLOADS_PATH } from "../src/views/web-landing/downloads-page/constants";
import {
  CURVE_PATH,
  DERIVATION_PATH_PATH,
  MULTISIG_COMPARISON_PATH,
  MULTISIG_TUTORIAL_PATH,
  TZ4_PATH,
} from "../src/views/guides/constants";
import { CSV_SPECS_PATH } from "../src/views/specs/constants";

const SITE_URL = "https://amami.jtez.xyz";

type RouteMetadata = {
  description: string;
  path: string;
  title: string;
};

const ROUTE_METADATA: Record<string, RouteMetadata> = {
  "/": {
    description:
      "Amami is a feature-rich, self-custodial Tezos desktop wallet for Linux, macOS and Windows: HD accounts, multisig, Ledger, staking and NFTs.",
    path: "/",
    title: "Amami — A feature-rich Tezos desktop wallet",
  },
  [DOWNLOADS_PATH]: {
    description:
      "Download Amami for Windows, macOS (Apple Silicon and Intel) and Linux (.deb and .rpm) from the latest release.",
    path: DOWNLOADS_PATH,
    title: "Downloads — Amami",
  },
  [DERIVATION_PATH_PATH]: {
    description:
      "Learn how Amami derives HD Tezos accounts from a single seed phrase, which BIP-44 derivation paths it uses and how to restore accounts safely.",
    path: DERIVATION_PATH_PATH,
    title: "Derivation paths — Amami",
  },
  [CURVE_PATH]: {
    description:
      "Learn how Ed25519 (tz1), Secp256k1 (tz2) and P-256 (tz3) signing curves work in Amami and what to keep in mind when restoring a Tezos account.",
    path: CURVE_PATH,
    title: "Signing curves — Amami",
  },
  [TZ4_PATH]: {
    description:
      "What Tezos tz4 (BLS) accounts are, how Amami generates, imports, backs up and uses them, and which limitations remain.",
    path: TZ4_PATH,
    title: "tz4 accounts — Amami",
  },
  [MULTISIG_COMPARISON_PATH]: {
    description:
      "Compare Amami's contract multisig (KT1) with its native tz4 multisig (BLS): code, M-of-N vs N-of-N signing, coordination, staking and key limitations.",
    path: MULTISIG_COMPARISON_PATH,
    title: "Contract vs native multisig — Amami",
  },
  [MULTISIG_TUTORIAL_PATH]: {
    description:
      "Step-by-step tutorial for creating, backing up, signing and executing contract multisig and native tz4 multisig operations in Amami.",
    path: MULTISIG_TUTORIAL_PATH,
    title: "Multisig tutorial — Amami",
  },
  [CSV_SPECS_PATH]: {
    description:
      "Reference for the CSV files Amami accepts for batch Tez and token transfers, including columns, amount format and validation rules.",
    path: CSV_SPECS_PATH,
    title: "CSV file specs — Amami",
  },
  "/tos": {
    description:
      "Terms of Service governing the use of the Amami self-custodial Tezos desktop wallet, its open-source license, risks and user responsibilities.",
    path: "/tos",
    title: "Terms of Service — Amami",
  },
  "/privacypolicy": {
    description:
      "Privacy Policy for Amami: local-first storage, encrypted wallet secrets, no telemetry or tracking, and the third-party services the app contacts.",
    path: "/privacypolicy",
    title: "Privacy Policy — Amami",
  },
};

const HOME_METADATA = ROUTE_METADATA["/"];

const updateMetaContent = (selector: string, content: string) => {
  document.head.querySelector<HTMLMetaElement>(selector)?.setAttribute("content", content);
};

export const useRouteMetadata = () => {
  const { pathname } = useLocation();
  const metadata = ROUTE_METADATA[pathname] ?? HOME_METADATA;

  useEffect(() => {
    document.title = metadata.title;
    updateMetaContent('meta[name="description"]', metadata.description);

    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');

    if (!canonical) {
      return;
    }

    const url = `${SITE_URL}${metadata.path}`;

    canonical.href = url;
    updateMetaContent('meta[property="og:title"]', metadata.title);
    updateMetaContent('meta[property="og:description"]', metadata.description);
    updateMetaContent('meta[property="og:url"]', url);
    updateMetaContent('meta[name="twitter:title"]', metadata.title);
    updateMetaContent('meta[name="twitter:description"]', metadata.description);
  }, [metadata]);
};
