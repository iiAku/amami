import { Separator, Skeleton, useAddressKind } from "@amami/components";
import {
  type Account,
  type NFTBalance,
  fullId,
  isNativeMultisigAccount,
  sortedByLastUpdate,
} from "@amami/core";
import { useAccountNfts, useIsAssetsInitialized, usePendingMultisigOperationCount, useSelectedNetwork } from "@amami/state";

import { memo, useEffect, useMemo, useState } from "react";
import { Link } from "react-router";

import { AccountTileBalances } from "./AccountTileBalances";
import {
  AccountTileBase,
  type IconGradientOptions,
  gradientFromColor,
} from "./AccountTileBase";
import { AccountTileIcon } from "./AccountTileIcon";
import { AccountTileNFT } from "./AccountTileNFT";
import { hasNFTPreviewMedia } from "./nftThumbnail";
import { color as identiconColor } from "../Identicon";
import {
  getNativeMultisigSetupStatus,
  getNativeMultisigSetupStatusLabel,
} from "../SendFlow/Multisig/Wizard/nativeMultisigSetup";
import {
  readCachedNftPreviewCount,
  writeCachedNftPreviewCount,
} from "../../utils/cached-nft-preview-counts";

export { AccountTileBase, type IconGradientOptions, gradientFromColor };

const MAX_PREVIEW_NFTS = 6;

const accountIconGradientColor = (account: Account) => identiconColor(account.address.pkh);

export const accountIconGradient = ({
  account,
  ...options
}: { account: Account } & IconGradientOptions) =>
  gradientFromColor(accountIconGradientColor(account), options);

export const contactIconGradient = ({
  pkh,
  ...options
}: { pkh: string } & IconGradientOptions) => gradientFromColor(identiconColor(pkh), options);

export const AccountTile = memo(function AccountTile({
  account,
  isSelected,
  onSelect,
}: {
  account: Account;
  isSelected?: boolean;
  onSelect?: (account: Account) => void;
}) {
  const pkh = account.address.pkh;
  const addressKind = useAddressKind(account.address);
  const nfts = sortedByLastUpdate(useAccountNfts(pkh));
  const network = useSelectedNetwork();
  const isInitialized = useIsAssetsInitialized();
  const pendingMultisigOperations = usePendingMultisigOperationCount(account);
  const nativeSetupStatus = isNativeMultisigAccount(account)
    ? getNativeMultisigSetupStatus(account)
    : undefined;
  const [hiddenNFTs, setHiddenNFTs] = useState<string[]>([]);

  const previewableNFTs = nfts.filter(hasNFTPreviewMedia);
  const previewNFTs = previewableNFTs
    .slice(0, MAX_PREVIEW_NFTS)
    .filter(nft => !hiddenNFTs.includes(fullId(nft)));
  const hasMoreNFTs = nfts.length > MAX_PREVIEW_NFTS;

  // While the NFTs load, keep the row height with the last known count.
  const cachedPreviewCount = useMemo(
    () => readCachedNftPreviewCount(network.name, pkh),
    [network.name, pkh]
  );
  const previewCount =
    previewNFTs.length > 0 ? previewNFTs.length : isInitialized ? 0 : cachedPreviewCount;

  useEffect(() => {
    if (isInitialized) {
      writeCachedNftPreviewCount(network.name, pkh, previewNFTs.length);
    }
  }, [isInitialized, network.name, pkh, previewNFTs.length]);

  const hideNFT = (nft: NFTBalance) => {
    const nftId = fullId(nft);
    setHiddenNFTs(hidden => (hidden.includes(nftId) ? hidden : [...hidden, nftId]));
  };

  return (
    <div
      className="
        z-2 flex cursor-pointer flex-col rounded-lg border border-solid p-4
        outline-0 -outline-offset-2 outline-green/60
        hover:outline-1
        motion-safe:hover:transition-[outline-color,outline-width]
        motion-safe:hover:duration-150
      "
      data-testid="account-tile-container"
      onClick={() => onSelect?.(account)}
      style={{
        background: accountIconGradient({
          left: "-10px",
          top: "-10px",
          account,
          radius: previewNFTs.length > 0 ? "120px" : "100px",
        }),
        borderColor: isSelected ? "var(--color-orange-light)" : "var(--color-gray-900)",
      }}
    >
      <div className="flex items-center gap-3 min-inline-0">
        <AccountTileIcon account={account} size="lg" />
        <div
          className="
            flex flex-1 items-center justify-between gap-3 min-inline-0
          "
          data-testid={`account-tile-${pkh}` + (isSelected ? "-selected" : "")}
        >
          <div className="min-inline-0" data-testid="account-identifier">
            <div className="flex items-center gap-2 min-inline-0">
              {addressKind.label && (
                <h2 className="truncate text-sm font-semibold">{addressKind.label}</h2>
              )}
              {pendingMultisigOperations > 0 && (
                <span
                  className="
                    shrink-0 rounded-md bg-orange/15 px-1.5 py-0.5 font-mono
                    text-xs text-orange-light
                  "
                  data-testid="pending-multisig-badge"
                >
                  {pendingMultisigOperations} pending
                </span>
              )}
              {nativeSetupStatus && (
                <span
                  className="
                    shrink-0 rounded-md bg-orange/15 px-1.5 py-0.5 font-mono
                    text-xs text-orange-light
                  "
                  data-testid="native-multisig-setup-badge"
                >
                  {getNativeMultisigSetupStatusLabel(nativeSetupStatus)}
                </span>
              )}
            </div>
            <p className="font-mono text-xs break-all text-gray-450" data-testid="account-address">
              {pkh}
            </p>
          </div>
          <AccountTileBalances pkh={pkh} />
        </div>
      </div>
      {previewCount > 0 && (
        <div className="flex flex-col" data-testid="nfts-list">
          <Separator className="mbs-4" />
          <div className="mbs-4 flex gap-1">
            {previewNFTs.length > 0
              ? previewNFTs.map(nft => (
                  <AccountTileNFT
                    key={fullId(nft)}
                    nft={nft}
                    owner={pkh}
                    onUnavailable={() => hideNFT(nft)}
                  />
                ))
              : Array.from({ length: previewCount }, (_, index) => (
                  <Skeleton className="rounded-sm block-8 inline-8" key={index} />
                ))}
            {hasMoreNFTs && (
              <Link
                data-testid="show-more-nfts-link"
                onClick={event => event.stopPropagation()}
                to={`/home/${pkh}?tab=nfts`}
              >
                <div className="
                  rounded-sm border border-transparent bg-gray-600 block-8
                  hover:border-green/60
                  motion-safe:transition-opacity motion-safe:duration-150
                ">
                  <p className="text-center font-bold text-gray-450 inline-8">…</p>
                </div>
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
});
