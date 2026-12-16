import { format } from "@taquito/utils";
import { BigNumber } from "bignumber.js";

import { TEZ, TEZ_DECIMALS } from "./constants";
const ELLIPSIS = "…";

export const truncate = (name: string, len: number) =>
  name.length > len ? name.slice(0, len - 3) + "..." : name;

export const truncateMiddle = (text: string, len: number): string => {
  if (text.length <= len) {
    return text;
  }

  if (len <= 1) {
    return text.slice(0, len);
  }

  const visibleCharacters = len - 1;
  const start = Math.ceil(visibleCharacters / 2);
  const end = Math.floor(visibleCharacters / 2);

  return `${text.slice(0, start)}${ELLIPSIS}${end ? text.slice(-end) : ""}`;
};

export const tezToMutez = (tez: string): BigNumber =>
  format("tz", "mutez", tez) as unknown as BigNumber;

export const mutezToTez = (mutez: BigNumber | string | number) =>
  format("mutez", "tz", mutez.toString()) as unknown as BigNumber;

export const formatTezAmount = (
  mutez: BigNumber | string | number,
  minimumFractionDigits?: number
): string => {
  const tezAmount = BigNumber(mutezToTez(mutez)).toNumber();
  // show up to 6 digits after the decimal point, without trailing zeros
  const formatter = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: minimumFractionDigits ?? 0,
    maximumFractionDigits: TEZ_DECIMALS,
  });

  return formatter.format(tezAmount);
};

export const formatTezAmountTruncated = (
  mutez: BigNumber | string | number,
  decimals = 2
): string => {
  const tezAmount = BigNumber(mutezToTez(mutez)).decimalPlaces(decimals, BigNumber.ROUND_DOWN);
  const formatter = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });

  return formatter.format(tezAmount.toNumber());
};

export const prettyTezAmount = (mutez: BigNumber | string | number): string => {
  const fee = formatTezAmount(mutez);

  return `${fee} ${TEZ}`;
};

export const prettyTezAmountTruncated = (
  mutez: BigNumber | string | number,
  decimals = 2
): string => {
  const fee = formatTezAmountTruncated(mutez, decimals);

  return `${fee} ${TEZ}`;
};

export const formatTezAmountMin0Decimals = (mutez: BigNumber | string | number): string => {
  const fee = formatTezAmount(mutez, 0);

  return `${fee} ${TEZ}`;
};

export const formatUsdAmount = (usd: BigNumber | string | number): string => {
  const formatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  return formatter.format(BigNumber(usd).toNumber());
};

// Generates displayed account address string from public key hash
export const formatPkh = (pkh: string, visibleChars = 5) =>
  `${pkh.slice(0, visibleChars)}${ELLIPSIS}${pkh.slice(-visibleChars)}`;
