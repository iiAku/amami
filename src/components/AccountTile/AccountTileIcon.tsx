import { type Account } from "@amami/core";
import { cn } from "@amami/components";
import { memo } from "react";

import {
  KeyIcon,
  LedgerIcon,
} from "../../assets/icons";
import { type AddressTileIconSize } from "../AddressTile/AddressTileIconSize";
import { Identicon } from "../Identicon";

const TILE_SIZES = {
  sm: {
    tile: "size-7.5",
    glyph: "size-5",
  },
  lg: {
    tile: "size-12",
    glyph: "size-7",
  },
  xl: {
    tile: "size-18",
    glyph: "size-9",
  },
} as const;

const IDENTICON_SIZES = { sm: 30, lg: 48, xl: 72 } as const;

const BADGE_SIZES = {
  sm: { badge: "block-3.5 inline-3.5", glyph: "block-2 inline-2" },
  lg: { badge: "block-4.5 inline-4.5", glyph: "block-2.5 inline-2.5" },
  xl: { badge: "block-6 inline-6", glyph: "block-3.5 inline-3.5" },
} as const;

const SIZES = {
  xl: {
    mnemonic: {
      identiconSize: 72,
    },
    secret_key: {
      identiconSize: 72,
    },
  },
  lg: {
    mnemonic: {
      identiconSize: 48,
    },
    secret_key: {
      identiconSize: 48,
    },
  },
  sm: {
    mnemonic: {
      identiconSize: 30,
    },
    secret_key: {
      identiconSize: 30,
    },
  },
} as const;

/**
 * Displays an icon for an account based on its type.
 *
 * @param account - The account to display the icon for.
 * @param size - The size of the icon.
 */
export const AccountTileIcon = memo(
  ({
    account,
    size,
    stretch = false,
  }: {
    account: Account;
    size: AddressTileIconSize | "xl";
    stretch?: boolean;
  }) => {
    const sizeObj = SIZES[size];
    const tileSize = TILE_SIZES[size];

    switch (account.type) {
      case "secret_key":
        return (
          <Identicon
            address={account.address}
            identiconSize={sizeObj.secret_key.identiconSize}
            stretch={stretch}
          />
        );
      case "mnemonic":
        return (
          <Identicon
            address={account.address}
            identiconSize={sizeObj.mnemonic.identiconSize}
            stretch={stretch}
          />
        );
      case "ledger":
      case "multisig": {
        const badgeSize = BADGE_SIZES[size];
        const Icon = account.type === "ledger" ? LedgerIcon : KeyIcon;

        return (
          <div
            className={cn(
              "relative shrink-0 rounded-sm",
              stretch ? "absolute inset-0 block-full inline-full" : tileSize.tile
            )}
          >
            <Identicon
              address={account.address}
              identiconSize={IDENTICON_SIZES[size]}
              stretch={stretch}
            />
            <div
              className={cn(
                `
                  absolute inset-e-0 inset-be-0 z-4 grid place-items-center
                  rounded-br-xs rounded-tl-xs bg-gray-900
                `,
                badgeSize.badge
              )}
            >
              <Icon className={cn("stroke-gray-300", badgeSize.glyph)} />
            </div>
          </div>
        );
      }

    }
  }
);
