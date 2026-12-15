import { type ReactNode } from "react";

import { BakerIcon } from "../../assets/icons/Baker";
import { BatchIcon } from "../../assets/icons/Batch";
import { DiamondIcon } from "../../assets/icons/Diamond";
import { KeyIcon } from "../../assets/icons/Key";
import { LockIcon } from "../../assets/icons/Lock";
import { SlidersIcon } from "../../assets/icons/Sliders";
import { Card, CircleIcon } from "../web-ui";

const FEATURES: Array<{
  description: string;
  icon: ReactNode;
  title: string;
}> = [
    {
      description:
        "Derive multiple accounts from a single seed phrase, import secret keys, or sign transactions with a Ledger device over USB.",
      icon: <SlidersIcon />,
      title: "HD & Hardware Accounts",
    },
    {
      description:
        "Originate and manage on-chain multi-signature contracts with custom approval thresholds and pending proposal tracking.",
      icon: <KeyIcon className="block-6 inline-6" />,
      title: "Multi-signature Contracts",
    },
    {
      description:
        "Bundle multiple Tez, FA1.2, and FA2 transfers or delegations into a single operation, or load batch transfers from a CSV file.",
      icon: <BatchIcon className="block-6 inline-6" />,
      title: "Batch Operations & CSV",
    },
    {
      description:
        "Delegate to Tezos bakers, stake and unstake balances, and finalize unstake requests directly from each account.",
      icon: <BakerIcon className="block-6 inline-6" />,
      title: "Staking & Delegation",
    },
    {
      description:
        "Inspect FA1.2 and FA2 token balances and browse your NFT collection with full metadata, attributes, and properties.",
      icon: <DiamondIcon className="block-6 inline-6" />,
      title: "Tokens & NFT Gallery",
    },
    {
      description:
        "Connect to Tezos dApps.",
      icon: <LockIcon className="block-6 inline-6" />,
      title: "DApps & Local Security",
    },
  ];

export const LandingFeatures = () => (
  <section aria-labelledby="capabilities-heading" className="mbs-16">
    <div className="mbe-6 flex items-baseline justify-between">
      <h2 className="text-xl font-semibold" id="capabilities-heading">
        Built for everyday Tezos operations
      </h2>
      <p className="
        hidden text-xs text-gray-450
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
        <Card.Root
          className="border border-gray-800 bg-gray-900 p-6"
          key={feature.title}
        >
          <Card.Body className="p-0!">
            <div className="mbe-4 flex items-center gap-3.5">
              <div className="shrink-0">
                <CircleIcon icon={feature.icon} size="44px" />
              </div>
              <h3 className="text-base font-semibold text-white">{feature.title}</h3>
            </div>
            <p className="text-sm/6 text-gray-400">{feature.description}</p>
          </Card.Body>
        </Card.Root>
      ))}
    </div>
  </section>
);
