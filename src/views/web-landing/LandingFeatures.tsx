import { type ReactNode } from "react";

import { BakerIcon } from "../../assets/icons/Baker";
import { BatchIcon } from "../../assets/icons/Batch";
import { DiamondIcon } from "../../assets/icons/Diamond";
import { KeyIcon } from "../../assets/icons/Key";
import { LockIcon } from "../../assets/icons/Lock";
import { SlidersIcon } from "../../assets/icons/Sliders";
import { LandingCard, LandingCardHeader } from "./LandingCard";

const FEATURES: Array<{
  description: string;
  icon: ReactNode;
  title: string;
}> = [
    {
      description:
        "Derive multiple accounts from a single seed phrase, import secret keys, or sign transactions with a Ledger device over USB.",
      icon: <SlidersIcon aria-hidden="true" />,
      title: "HD & Hardware Accounts",
    },
    {
      description:
        "Originate and manage on-chain multi-signature contracts with custom approval thresholds and pending proposal tracking.",
      icon: <KeyIcon aria-hidden="true" className="block-6 inline-6" />,
      title: "Multi-signature Contracts",
    },
    {
      description:
        "Bundle multiple Tez, FA1.2, and FA2 transfers or delegations into a single operation, or load batch transfers from a CSV file.",
      icon: <BatchIcon aria-hidden="true" className="block-6 inline-6" />,
      title: "Batch Operations & CSV",
    },
    {
      description:
        "Delegate to Tezos bakers, stake and unstake balances, and finalize unstake requests directly from each account.",
      icon: <BakerIcon aria-hidden="true" className="block-6 inline-6" />,
      title: "Staking & Delegation",
    },
    {
      description:
        "Inspect FA1.2 and FA2 token balances and browse your NFT collection with full metadata, attributes, and properties.",
      icon: <DiamondIcon aria-hidden="true" className="block-6 inline-6" />,
      title: "Tokens & NFT Gallery",
    },
    {
      description:
        "Connect to Tezos dApps.",
      icon: <LockIcon aria-hidden="true" className="block-6 inline-6" />,
      title: "DApps & Local Security",
    },
  ];

export const LandingFeatures = () => (
  <section aria-labelledby="capabilities-heading" className="mbs-16">
    <div className="mbe-6 flex items-baseline justify-between gap-4">
      <h2 className="text-xl font-semibold" id="capabilities-heading">
        Built for everyday Tezos operations
      </h2>
      <p className="
        hidden font-standard text-xs text-gray-450
        sm:block
      ">
        Mainnet · Shadownet · Custom RPC &amp; TzKT
      </p>
    </div>

    <div className="
      grid grid-cols-1 gap-4
      md:grid-cols-2
      lg:grid-cols-3
    ">
      {FEATURES.map(feature => (
        <LandingCard as="article" key={feature.title}>
          <LandingCardHeader
            icon={feature.icon}
            subtitle={feature.description}
            title={feature.title}
          />
        </LandingCard>
      ))}
    </div>
  </section>
);
