import {
  useHiddenSections,
  useIsAssetsInitialized,
  useSelectedNetwork,
  useShowDollarAmounts,
  useSpendableBalanceOfAllAccounts,
  useStakedBalanceOfAllAccounts,
} from "@amami/state";
import { Separator, Skeleton, cn } from "@amami/components";
import { formatUsdAmount, prettyTezAmount } from "@amami/tezos";

import { BigNumber } from "bignumber.js";
import { type ReactElement, memo, useEffect, useMemo } from "react";
import { Link } from "react-router";

import { AppHeaderStrip } from "./AppHeaderStrip";
import { AppVersion } from "./AppVersion";
import { MakiLogo } from "./MakiLogo";
import { MAIN_NAV_ITEMS, SECONDARY_NAV_ITEMS } from "./navigation";
import { NetworkSelector } from "./NetworkSelector";
import { TezRecapDisplay } from "./TezRecapDisplay";
import { UpdateAppButton } from "./UpdateAppButton";
import { useIsActiveNavItem } from "./useIsActiveNavItem";
import { readCachedSection, writeCachedAmount } from "../utils/cached-sidebar-balances";

export const SideNavbar = () => {
  const hiddenSections = useHiddenSections();
  const network = useSelectedNetwork();
  const isVisible = (to: string) => !hiddenSections.includes(to);

  return (
    <div
      className="flex flex-col bg-gray-900"
      data-testid="side-navbar"
      style={{ padding: "0 30px 30px", width: "236px" }}
    >
      <AppHeaderStrip topOffset={42}>
        <Link
          className="
            flex items-end gap-2.5 block-9.5 transition-opacity
            hover:opacity-80
          "
          to="/home"
        >
          <MakiLogo className="block-9.5 inline-9.5" />
          <p className="
            font-mono text-2xl leading-none font-light tracking-widest
            text-gray-300 uppercase
          ">
            Amami
          </p>
        </Link>
      </AppHeaderStrip>
      <div className="flex flex-1 flex-col justify-between">
        <div className="block-full">
          <UpdateAppButton />
          <div className="mbs-4 flex">
            <NetworkSelector />
          </div>
          <TotalBalance network={network.name} />
          <StakedTotal network={network.name} />
          <div className="mbs-4">
            {MAIN_NAV_ITEMS.filter(item => isVisible(item.to)).map(item => (
              <MenuItem
                className={item.className}
                icon={item.icon}
                key={item.to}
                label={item.label}
                to={item.to}
              />
            ))}
          </div>
        </div>
        <div>
          <Separator />
          {SECONDARY_NAV_ITEMS.filter(item => isVisible(item.to)).map(item => (
            <MenuItem
              className={item.className}
              icon={item.icon}
              key={item.to}
              label={item.label}
              to={item.to}
            />
          ))}
          <AppVersion className="mbs-6 text-start text-sm text-gray-450" />
        </div>
      </div>
    </div>
  );
};

const SELECTED_MENU_ITEM_CLASSES = `
  rounded-e-md bg-gray-800 text-white font-medium
  hover:bg-gray-800
`;

const UNSELECTED_MENU_ITEM_CLASSES = `
  rounded-md bg-transparent text-gray-400
  hover:bg-gray-800 hover:text-white
`;

const MENU_ITEM_CLASSES = `
  relative mbe-1 flex items-center justify-start p-2.5
  motion-safe:transition-colors motion-safe:duration-150
`;

const MENU_ITEM_CONTENT_CLASSES = "flex items-center";

const MenuItem = memo(function MenuItem({
  icon,
  label,
  to,
  className,
}: {
  label: string;
  icon: ReactElement;
  to: string;
  className?: string;
}) {
  const isSelected = useIsActiveNavItem(to);

  return (
    <a aria-current={isSelected ? "page" : undefined} href={`#${to}`}>
      <div
        className={cn(
          MENU_ITEM_CLASSES,
          isSelected ? SELECTED_MENU_ITEM_CLASSES : UNSELECTED_MENU_ITEM_CLASSES,
          className
        )}
      >
        {isSelected && (
          <span
            aria-hidden="true"
            className="
              absolute inset-s-0 inset-bs-0 bg-green block-full inline-0.5
            "
          />
        )}
        <span className={MENU_ITEM_CONTENT_CLASSES}>
          {icon}
          <p className="ms-2.5 text-sm">{label}</p>
        </span>
      </div>
    </a>
  );
});

const TotalBalance = ({ network }: { network: string }) => {
  const balance = useSpendableBalanceOfAllAccounts();
  const showDollarAmounts = useShowDollarAmounts();
  const isInitialized = useIsAssetsInitialized();
  const cached = useMemo(() => readCachedSection(network).balance, [network]);

  // With no fetched balances the selector returns null: show the last known
  // value (or 0 once the assets are loaded) instead of keeping the skeleton.
  const mutez = balance?.mutez ?? cached?.mutez ?? (isInitialized ? "0" : undefined);
  const usd = showDollarAmounts
    ? balance?.usd ?? (cached?.usd ? BigNumber(cached.usd) : undefined)
    : undefined;

  useEffect(() => {
    if (balance) {
      writeCachedAmount(network, "balance", {
        mutez: balance.mutez,
        usd: balance.usd?.toString(),
      });
    }
  }, [balance, network]);

  return (
    <div className="mbs-4" data-testid="total-balance">
      <p className="mbe-1 text-xs tracking-wide text-gray-450 uppercase">Balance</p>
      <div className={showDollarAmounts ? "min-block-12.5" : "min-block-6"}>
        {mutez !== undefined ? (
          <TezRecapDisplay balance={mutez} dollarBalance={usd} />
        ) : (
          <div
            aria-label="Loading total balance"
            data-testid="total-balance-skeleton"
            role="status"
          >
            <div className="flex items-center block-6">
              <Skeleton className="rounded-sm block-4 inline-24" />
            </div>
            {showDollarAmounts && (
              <div className="mbs-1.5 flex items-center block-5">
                <Skeleton className="rounded-sm block-3 inline-16" />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const StakedTotal = ({ network }: { network: string }) => {
  const staked = useStakedBalanceOfAllAccounts();
  const showDollarAmounts = useShowDollarAmounts();
  const isInitialized = useIsAssetsInitialized();
  const cached = useMemo(() => readCachedSection(network).staked, [network]);

  // With no staked balances the selector returns null: show the last known
  // value (or 0 once the assets are loaded) instead of keeping the skeleton.
  const mutez = staked?.mutez ?? cached?.mutez ?? (isInitialized ? "0" : undefined);
  const usd = showDollarAmounts ? staked?.usd ?? cached?.usd : undefined;

  useEffect(() => {
    if (staked) {
      writeCachedAmount(network, "staked", {
        mutez: staked.mutez,
        usd: staked.usd?.toString(),
      });
    }
  }, [staked, network]);

  if (mutez !== undefined && Number(mutez) === 0) {
    return null;
  }

  return (
    <div className="mbs-4 mbe-9.25" data-testid="total-staked">
      <p className="mbe-1 text-xs tracking-wide text-gray-450 uppercase">Staked</p>
      <div className={showDollarAmounts ? "min-block-10" : "min-block-5"}>
        {mutez !== undefined ? (
          <>
            <p className="truncate font-mono text-sm text-gray-300">{prettyTezAmount(mutez)}</p>
            {usd && (
              <p className="mbs-0.5 truncate font-mono text-xs text-gray-450">
                {formatUsdAmount(usd)}
              </p>
            )}
          </>
        ) : (
          <>
            <Skeleton className="rounded-sm block-5 inline-16" />
            {showDollarAmounts && <Skeleton className="mbs-0.5 rounded-sm block-4.5 inline-12" />}
          </>
        )}
      </div>
    </div>
  );
};
