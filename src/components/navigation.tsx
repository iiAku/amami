import { type ReactElement } from "react";

import {
  AccountsIcon,
  AddressBookIcon,
  BakerIcon,
  BatchIcon,
  CoinIcon,
  DiamondIcon,
  GearIcon,
  HelpIcon,
  RefreshClockIcon,
} from "../assets/icons";

export type NavItem = {
  label: string;
  to: string;
  icon: ReactElement;
  className?: string;
  isHideable?: boolean;
};

const NAV_ICON_CLASSES = "block-5 inline-5";

export const MAIN_NAV_ITEMS: NavItem[] = [
  {
    icon: <AccountsIcon className={NAV_ICON_CLASSES} stroke="currentColor" strokeWidth={1.25} />,
    label: "Accounts",
    to: "/home",
  },
  {
    icon: <DiamondIcon className={NAV_ICON_CLASSES} stroke="currentColor" strokeWidth={1.25} />,
    isHideable: true,
    label: "NFTs",
    to: "/nfts",
  },
  {
    icon: <RefreshClockIcon className={NAV_ICON_CLASSES} stroke="currentColor" strokeWidth={1.25} />,
    isHideable: true,
    label: "Operations",
    to: "/operations",
  },
  {
    icon: <BakerIcon className={NAV_ICON_CLASSES} stroke="currentColor" strokeWidth={1.25} />,
    isHideable: true,
    label: "Rewards",
    to: "/rewards",
  },
  {
    icon: <CoinIcon className={NAV_ICON_CLASSES} stroke="currentColor" strokeWidth={1.25} />,
    isHideable: true,
    label: "Tokens",
    to: "/tokens",
  },
  {
    icon: <BatchIcon className={NAV_ICON_CLASSES} stroke="currentColor" strokeWidth={1.25} />,
    isHideable: true,
    label: "Batch",
    to: "/batch",
  },
];

export const SECONDARY_NAV_ITEMS: NavItem[] = [
  {
    className: "mbs-5.5",
    icon: <AddressBookIcon className={NAV_ICON_CLASSES} stroke="currentColor" strokeWidth={1.25} />,
    isHideable: true,
    label: "Address Book",
    to: "/address-book",
  },
  {
    icon: <GearIcon className={NAV_ICON_CLASSES} stroke="currentColor" strokeWidth={1.25} />,
    label: "Settings",
    to: "/settings",
  },
  {
    icon: <HelpIcon className={NAV_ICON_CLASSES} stroke="currentColor" strokeWidth={1.25} />,
    isHideable: true,
    label: "Help",
    to: "/help",
  },
];

export const ALL_NAV_ITEMS = [...MAIN_NAV_ITEMS, ...SECONDARY_NAV_ITEMS];

export const HIDEABLE_NAV_ITEMS = ALL_NAV_ITEMS.filter(item => item.isHideable);

export const getNavSection = (pathname: string) =>
  ALL_NAV_ITEMS.find(({ to }) => pathname === to || pathname.startsWith(`${to}/`))?.to;
