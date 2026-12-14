import { type AmamiV1Backup, type EncryptedData, decrypt, encrypt } from "@amami/crypto";
import { derivePublicKeyPair, generateHash, makeDerivationPath } from "@amami/tezos";
import { CustomError } from "@amami/utils";

import { VERSION } from "../migrations";
import { type AccountsState } from "../slices";

const INVALID_BACKUP_ERROR = "Invalid backup file.";
const NO_SUPPORTED_ACCOUNTS_ERROR = "The backup does not contain any supported accounts.";
export const BACKUP_PASSWORD_REQUIRED_ERROR =
  "This backup is encrypted. Enter its password to restore it.";

const V1_DEFAULT_TEMPLATE = "44'/1729'/?'/0'";

const normalizeV1Template = (template?: string) =>
  (template ?? V1_DEFAULT_TEMPLATE).replace(/^m\//, "");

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

const isEncryptedBackup = (value: Record<string, unknown>) =>
  typeof value.iv === "string" && typeof value.salt === "string" && typeof value.data === "string";

const isV1Backup = (value: Record<string, unknown>) =>
  Array.isArray(value.recoveryPhrases) && Array.isArray(value.derivationPaths);

/**
 * Restores the old whole-file encrypted format (`{ iv, salt, data }`).
 * The decrypted payload is usually a flat backup; some versions stored only
 * the accounts state, which is wrapped as a backup without a root slice.
 */
const restoreEncryptedBackup = async (
  encrypted: EncryptedData,
  password: string
): Promise<Backup> => {
  const decrypted = await decrypt(encrypted, password);

  let inner: unknown;
  try {
    inner = JSON.parse(decrypted);
  } catch {
    return invalidBackup();
  }
  if (!isObject(inner)) {
    return invalidBackup();
  }

  if ("persist:accounts" in inner || "persist:root" in inner) {
    return prepareBackup(inner);
  }

  // The root slice is synthesized empty in the current shape, so mark it as
  // current to skip root migrations on rehydration.
  return prepareBackup({
    "persist:accounts": JSON.stringify(inner),
    "persist:root": JSON.stringify({ _persist: stateVersionMarker(VERSION) }),
  });
};

/**
 * Restores a V1 backup (`{ version: "1.0", derivationPaths, recoveryPhrases }`):
 * every recovery phrase becomes the account 0 of its derivation template.
 */
const restoreV1Backup = async (backup: AmamiV1Backup, password: string): Promise<Backup> => {
  const items: Record<string, unknown>[] = [];
  const seedPhrases: Record<string, EncryptedData> = {};

  for (const [index, encrypted] of backup.recoveryPhrases.entries()) {
    const mnemonic = await decrypt(encrypted, password, "V1");
    const derivationPathTemplate = normalizeV1Template(
      backup.derivationPaths[index] ?? backup.derivationPaths[0]
    );
    const derivationPath = makeDerivationPath(derivationPathTemplate, 0);
    const { pk, pkh } = await derivePublicKeyPair(mnemonic, derivationPath, "ed25519");
    const seedFingerPrint = generateHash();

    seedPhrases[seedFingerPrint] = await encrypt(mnemonic, password);
    items.push({
      type: "mnemonic",
      curve: "ed25519",
      pk,
      address: { type: "implicit", pkh },
      derivationPath,
      derivationPathTemplate,
      seedFingerPrint,
      label: `Restored account ${index}`,
      isVerified: true,
    });
  }

  if (items.length === 0) {
    throw new CustomError(NO_SUPPORTED_ACCOUNTS_ERROR);
  }

  // The accounts are synthesized in the current state shape, so they must be
  // marked with the current version to skip migrations on rehydration.
  return withCurrentStateVersion(
    prepareBackup({
      "persist:accounts": JSON.stringify({
        items: JSON.stringify(items),
        seedPhrases: JSON.stringify(seedPhrases),
      }),
      "persist:root": "{}",
    })
  );
};

export const parseBackupFile = async (content: string, password?: string): Promise<Backup> => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return invalidBackup();
  }
  if (!isObject(parsed)) {
    return invalidBackup();
  }

  if (isV1Backup(parsed)) {
    if (!password) {
      throw new CustomError(BACKUP_PASSWORD_REQUIRED_ERROR);
    }

    return restoreV1Backup(parsed as unknown as AmamiV1Backup, password);
  }

  if (isEncryptedBackup(parsed)) {
    if (!password) {
      throw new CustomError(BACKUP_PASSWORD_REQUIRED_ERROR);
    }

    return restoreEncryptedBackup(parsed as unknown as EncryptedData, password);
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
