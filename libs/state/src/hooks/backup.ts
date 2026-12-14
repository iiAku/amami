import { CustomError } from "@amami/utils";

import { type AccountsState } from "../slices";

const INVALID_BACKUP_ERROR = "Invalid backup file.";
const NO_SUPPORTED_ACCOUNTS_ERROR = "The backup does not contain any supported accounts.";

export const BACKUP_FORMAT_VERSION = 3;

export type Backup = {
  "persist:accounts": string;
  "persist:root": string;
};

export type VersionedBackup = {
  version: number;
  createdAt: string;
  appVersion: string;
  "persist:accounts": string | null;
  "persist:root": string | null;
};

const PRUNED_KEYS: Record<"accounts" | "root", readonly string[]> = {
  accounts: ["_persist", "password"],
  root: ["assets", "tokens", "errors", "protocolSettings", "session", "_persist"],
};

const prunePersistedValue = (raw: string | null, keys: readonly string[]) => {
  if (raw === null) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isObject(parsed)) {
      return raw;
    }

    const pruned: Record<string, unknown> = { ...parsed };
    for (const key of keys) {
      delete pruned[key];
    }

    return JSON.stringify(pruned);
  } catch {
    return raw;
  }
};

export type AccountsBackup = Record<keyof AccountsState, string>;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const invalidBackup = (): never => {
  throw new CustomError(INVALID_BACKUP_ERROR);
};

const parseObject = (value: unknown): Record<string, unknown> => {
  if (typeof value !== "string") {
    return invalidBackup();
  }

  try {
    const parsed: unknown = JSON.parse(value);

    return isObject(parsed) ? parsed : invalidBackup();
  } catch {
    return invalidBackup();
  }
};

const parseItems = (value: unknown): Record<string, unknown>[] => {
  let parsed: unknown = value;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      return invalidBackup();
    }
  }

  if (!Array.isArray(parsed) || !parsed.every(isObject)) {
    return invalidBackup();
  }

  return parsed;
};

const parseHiddenAccounts = (
  value: unknown,
  removedPkhs: string[]
): string[] | undefined => {
  if (value === undefined) {
    return undefined;
  }

  let parsed: unknown = value;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      return invalidBackup();
    }
  }

  if (!Array.isArray(parsed) || !parsed.every(pkh => typeof pkh === "string")) {
    return invalidBackup();
  }

  return parsed.filter(pkh => !removedPkhs.includes(pkh));
};

/**
 * Validates a backup and normalizes it to the current plain persistence format.
 *
 * Social accounts are dropped because the feature is no longer supported.
 */
export const prepareBackup = (backup: unknown): Backup => {
  if (!isObject(backup)) {
    return invalidBackup();
  }

  const accounts = parseObject(backup["persist:accounts"]);
  const root = parseObject(backup["persist:root"]);

  const items = parseItems(accounts.items);
  const supportedItems = items.filter(item => item.type !== "social");
  if (supportedItems.length === 0) {
    throw new CustomError(NO_SUPPORTED_ACCOUNTS_ERROR);
  }

  const socialPkhs = items.flatMap(item => {
    if (item.type !== "social") {
      return [];
    }

    const address = item.address;

    return isObject(address) && typeof address.pkh === "string" ? [address.pkh] : [];
  });
  const hiddenAccounts = parseHiddenAccounts(accounts.hiddenAccounts, socialPkhs);

  const normalizedAccounts: Record<string, unknown> = {
    ...accounts,
    items: JSON.stringify(supportedItems),
  };
  delete normalizedAccounts.defaultAccount;

  if (hiddenAccounts !== undefined) {
    normalizedAccounts.hiddenAccounts = JSON.stringify(hiddenAccounts);
  }

  return {
    "persist:accounts": JSON.stringify(normalizedAccounts),
    "persist:root": JSON.stringify(root),
  };
};

export const parseBackupFile = (content: string): Backup => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return invalidBackup();
  }

  return prepareBackup(parsed);
};

export const restorePersistedState = (
  backup: Pick<Backup, "persist:accounts" | "persist:root">
) => {
  localStorage.setItem("persist:accounts", backup["persist:accounts"]);
  localStorage.setItem("persist:root", backup["persist:root"]);
};

export const restoreBackupFile = (backup: Backup) => {
  restorePersistedState(backup);
  localStorage.removeItem("user_requirements_nonce");
};

export const makeVersionedBackup = (
  appVersion: string,
  createdAt = new Date()
): VersionedBackup => ({
  version: BACKUP_FORMAT_VERSION,
  createdAt: createdAt.toISOString(),
  appVersion,
  "persist:accounts": prunePersistedValue(
    localStorage.getItem("persist:accounts"),
    PRUNED_KEYS.accounts
  ),
  "persist:root": prunePersistedValue(localStorage.getItem("persist:root"), PRUNED_KEYS.root),
});

export const useDownloadBackupFile =
  (appVersion: string, flush?: () => Promise<void>) => async () => {
    // Redux-persist writes with throttling. Flush before reading localStorage so
    // the backup always contains the latest accounts.
    await flush?.();

    const rawBackup = JSON.stringify(makeVersionedBackup(appVersion));

    const link = document.createElement("a");

    const currentDate = new Date().toISOString().slice(0, 10);
    link.href = `data:text/json;charset=utf-8,${encodeURIComponent(rawBackup)}`;
    link.download = `AmamiBackup_${currentDate}.json`;

    link.click();
  };
