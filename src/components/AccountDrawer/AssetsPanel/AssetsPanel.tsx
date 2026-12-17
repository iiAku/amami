import {
  type Account,
  type FA12TokenBalance,
  type FA2TokenBalance,
  type NFTBalance,
  isNativeMultisigAccount,
} from "@amami/core";
import { useHasPendingMultisigOperations, useHasUnstakeRequests, useSelectedNetwork } from "@amami/state";
import { Button, Tabs } from "@amami/components";

import { EarnTab } from "./EarnTab";
import { NftsTab } from "./NftsTab";
import { OperationsTab } from "./OperationsTab";
import { PendingTab } from "./PendingTab";
import { TokensTab } from "./TokensTab";
import { ExternalLinkIcon } from "../../../assets/icons";
import { ExternalLink } from "../../ExternalLink";
import { RoundStatusDot } from "../../RoundStatusDot";
import { SmallTab } from "../../SmallTab";
import { useNativeMultisigNeedsProof } from "../../SendFlow/Multisig/useNativeMultisigRevealGuard";
import { getNativeMultisigSetupStatus } from "../../SendFlow/Multisig/Wizard/nativeMultisigSetup";

/**
 * Component that displays account assets in the account drawer
 *
 * Each tab owns its data subscription so an operations poll does not
 * re-render the NFTs, tokens or earn tabs.
 */
export const ASSETS_PANEL_TABS = ["pending", "operations", "nfts", "tokens", "earn"] as const;

export type AssetsPanelTab = (typeof ASSETS_PANEL_TABS)[number];

export const isAssetsPanelTab = (value: string | null): value is AssetsPanelTab =>
  ASSETS_PANEL_TABS.includes(value as AssetsPanelTab);

export const AssetsPanel = ({
  tokens,
  nfts,
  account,
  initialTab,
}: {
  tokens?: Array<FA12TokenBalance | FA2TokenBalance>;
  nfts?: NFTBalance[];
  account: Account;
  initialTab?: AssetsPanelTab;
}) => {
  const hasPendingMultisigOperations = useHasPendingMultisigOperations(account);
  const hasPendingUnstakeRequests = useHasUnstakeRequests(account.address.pkh);
  const nativeNeedsProof = useNativeMultisigNeedsProof(account);
  const nativeSetupStatus = isNativeMultisigAccount(account)
    ? getNativeMultisigSetupStatus(account)
    : undefined;
  const hasActiveSetup = isNativeMultisigAccount(account) && !!account.setup;
  const showSetupPrompt = !!nativeSetupStatus && (hasActiveSetup || nativeNeedsProof);
  const showPendingTab =
    hasPendingMultisigOperations || hasPendingUnstakeRequests || showSetupPrompt;

  const network = useSelectedNetwork();

  return (
    <Tabs.Root
      className="mbs-5 flex flex-col inline-full"
      data-testid="asset-panel"
      defaultValue={initialTab ?? (showPendingTab ? "pending" : "operations")}
      key={`${account.address.pkh}:${initialTab ?? "default"}:${showPendingTab ? "pending" : "default"}`}
    >
      <Tabs.List className="relative justify-between" data-testid="asset-panel-tablist">
        <div className="flex">
          {showPendingTab && (
            <SmallTab data-testid="account-card-pending-tab" value="pending">
              <RoundStatusDot className="bg-orange-light" />
              <p>Pending</p>
            </SmallTab>
          )}
          <SmallTab data-testid="account-card-operations-tab" value="operations">
            Operations
          </SmallTab>
          <SmallTab data-testid="account-card-nfts-tab" value="nfts">
            NFTs
          </SmallTab>
          <SmallTab data-testid="account-card-tokens-tab" value="tokens">
            Tokens
          </SmallTab>
          <SmallTab data-testid="account-card-earn-tab" value="earn">
            Earn
          </SmallTab>
        </div>

        <div className="absolute inset-e-0 inset-bs-1/2 -translate-y-1/2">
          <ExternalLink href={`${network.tzktExplorerUrl}/${account.address.pkh}`}>
            <Button className="p-0" variant="CTAWithIcon">
              <p className="me-1.75 text-sm">View on TzKT</p>
              <ExternalLinkIcon className="stroke-inherit block-3.5 inline-3.5" />
            </Button>
          </ExternalLink>
        </div>
      </Tabs.List>
      <Tabs.ContentGroup className="block-full">
        {showPendingTab && (
          <Tabs.Content
            className="overflow-x-hidden px-0 pbs-6 pbe-15 block-full"

            data-testid="account-card-pending-tab-panel"
            value="pending"
          >
            <PendingTab
              account={account}
              hasPendingMultisigOperations={hasPendingMultisigOperations}
              hasPendingUnstakeRequests={hasPendingUnstakeRequests}
              showSetupPrompt={showSetupPrompt}
            />
          </Tabs.Content>
        )}

        <Tabs.Content
          className="overflow-x-hidden px-0 pbs-6 pbe-15 block-full"

          data-testid="account-card-operations-tab-panel"
          value="operations"
        >
          <OperationsTab account={account} />
        </Tabs.Content>

        <Tabs.Content
          className="overflow-x-hidden px-0 pbs-6 pbe-0 block-full"

          data-testid="account-card-nfts-tab-panel"
          value="nfts"
        >
          <NftsTab account={account} nfts={nfts} />
        </Tabs.Content>

        <Tabs.Content
          className="overflow-x-hidden px-0 pbs-6 block-full"

          data-testid="account-card-tokens-tab-panel"
          value="tokens"
        >
          <TokensTab account={account} tokens={tokens} />
        </Tabs.Content>

        <Tabs.Content
          className="overflow-x-hidden px-0 pbs-6"

          data-testid="account-card-earn-tab-panel"
          value="earn"
        >
          <EarnTab account={account} />
        </Tabs.Content>
      </Tabs.ContentGroup>
    </Tabs.Root>
  );
};
