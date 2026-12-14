import { CustomError } from "@amami/utils";

import { VERSION } from "../migrations";
import { type AccountsState } from "../slices";

const INVALID_BACKUP_ERROR = "Invalid backup file.";
const NO_SUPPORTED_ACCOUNTS_ERROR = "The backup does not contain any supported accounts.";
export const BACKUP_FROM_NEWER_VERSION_ERROR =
  "This backup was created by a newer version of Amami. Update the app to restore it.";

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
  accounts: ["password"],
  root: ["assets", "tokens", "errors", "protocolSettings", "session"],
};

// redux-persist stores every slice value as a JSON string, `_persist` included.
const stateVersionMarker = (version: number) => JSON.stringify({ version, rehydrated: true });

const hasStateVersion = (value: unknown) => {
  if (isObject(value)) {
    return typeof value.version === "number";
  }
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      return isObject(parsed) && typeof parsed.version === "number";
    } catch {
      return false;
    }
  }

  return false;
};

const prunePersistedValue = (
  raw: string | null,
  keys: readonly string[],
  stateVersion: number
) => {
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
    // `_persist.version` tells redux-persist which migrations to run on
    // rehydration. Without it every migration would run over current data.
    pruned._persist = stateVersionMarker(stateVersion);

    return JSON.stringify(pruned);
  } catch {
    return raw;
  }
};

const withStateVersion = (raw: string): string => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return raw;
  }
  if (!isObject(parsed) || hasStateVersion(parsed._persist)) {
    return raw;
  }

  return JSON.stringify({ ...parsed, _persist: stateVersionMarker(VERSION) });
};

const withCurrentStateVersion = (backup: Backup): Backup => ({
  "persist:accounts": withStateVersion(backup["persist:accounts"]),
  "persist:root": withStateVersion(backup["persist:root"]),
});

const getStateVersion = (raw: string): number | undefined => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return undefined;
  }
  if (!isObject(parsed)) {
    return undefined;
  }

  let persist = parsed._persist;
  if (typeof persist === "string") {
    try {
      persist = JSON.parse(persist);
    } catch {
      return undefined;
    }
  }

  return isObject(persist) && typeof persist.version === "number" ? persist.version : undefined;
};

const assertNotFromFuture = (backup: Backup) => {
  const versions = [backup["persist:accounts"], backup["persist:root"]].map(getStateVersion);
  if (versions.some(version => version !== undefined && version > VERSION)) {
    throw new CustomError(BACKUP_FROM_NEWER_VERSION_ERROR);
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

  const result = {
    "persist:accounts": JSON.stringify(normalizedAccounts),
    "persist:root": JSON.stringify(root),
  };
  assertNotFromFuture(result);

  return result;
};

export const parseBackupFile = (content: string): Backup => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content.replace(/^\uFEFF/, ""));
  } catch {
    return invalidBackup();
  }
  if (!isObject(parsed)) {
    return invalidBackup();
  }

  const prepared = prepareBackup(parsed);
  if (parsed.version !== BACKUP_FORMAT_VERSION) {
    return prepared;
  }

  // V3 backups are snapshots of the current state shape. Older V3 files may
  // have been exported without `_persist.version`, so stamp the current one to
  // avoid re-running every migration on restore.
  return withCurrentStateVersion(prepared);
};

export const restorePersistedState = (
  backup: Pick<Backup, "persist:accounts" | "persist:root">
) => {
  localStorage.setItem("persist:accounts", backup["persist:accounts"]);
  localStorage.setItem("persist:root", backup["persist:root"]);
};

const STALE_LOCAL_STORAGE_KEYS = [
  "user_requirements_nonce",
  "passwordAttempts",
  "failedDecryptTime",
];

export const restoreBackupFile = (backup: Backup) => {
  restorePersistedState(backup);
  for (const key of STALE_LOCAL_STORAGE_KEYS) {
    localStorage.removeItem(key);
  }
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
    PRUNED_KEYS.accounts,
    VERSION
  ),
  "persist:root": prunePersistedValue(
    localStorage.getItem("persist:root"),
    PRUNED_KEYS.root,
    VERSION
  ),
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
