import {
  CURRENT_KDF,
  type EncryptedData,
  KDF_UNSUPPORTED_ERROR,
  decrypt,
  encrypt,
} from "@amami/crypto";
import { amamiBackup, recoveredPhrases, v21Backup, v21BackupPassword, v2Backup } from "@amami/test-utils";

import {
  BACKUP_FORMAT_VERSION,
  BACKUP_PASSWORD_REQUIRED_ERROR,
  type Backup,
  parseBackupFile,
  restoreBackupFile,
} from "./backup";
import { createAsyncMigrate } from "../createAsyncMigrate";
import { VERSION, accountsMigrations, mainStoreMigrations } from "../migrations";

const PASSWORD = "password";
const INVALID_BACKUP = "Invalid backup file.";
const NO_SUPPORTED_ACCOUNTS = "The backup does not contain any supported accounts.";
const WRONG_PASSWORD = "Error decrypting data: Invalid password";

const parse = (value: unknown, password?: string) =>
  parseBackupFile(typeof value === "string" ? value : JSON.stringify(value), password);

const parseAccounts = (backup: Backup) => JSON.parse(backup["persist:accounts"]);
const parseItems = (backup: Backup) => JSON.parse(parseAccounts(backup).items);
const parseRoot = (backup: Backup) => JSON.parse(backup["persist:root"]);
const persistMarker = (version = VERSION) => JSON.stringify({ version, rehydrated: true });
const parsePersistMarker = (value: unknown) =>
  typeof value === "string" ? JSON.parse(value) : value;

const ledgerAccount = {
  curve: "ed25519",
  derivationPath: "44'/1729'/?'/0'",
  derivationPathTemplate: "44'/1729'/?'/0'",
  type: "ledger",
  pk: "sppk7ZrrFmeLtGyDchMcGGMv1SDYpNQeexqwem3F3RByWkyWdgAxpy5",
  address: { type: "implicit", pkh: "tz2FMghcbuooCeh2yL6MnK33ywCDksD8x5Q1" },
  label: "Ledger",
};

const makeFlatBackup = ({
  accounts = {},
  root = {},
}: {
  accounts?: Record<string, unknown>;
  root?: Record<string, unknown>;
} = {}) => ({
  "persist:accounts": JSON.stringify({
    items: JSON.stringify([ledgerAccount]),
    seedPhrases: "{}",
    ...accounts,
  }),
  "persist:root": JSON.stringify({ multisigs: "{}", ...root }),
});

const makeV3 = (flat: ReturnType<typeof makeFlatBackup>, extra: Record<string, unknown> = {}) => ({
  version: BACKUP_FORMAT_VERSION,
  createdAt: "2026-12-14T00:00:00.000Z",
  appVersion: "0.13.0",
  ...flat,
  ...extra,
});

const deserializePersisted = (payload: string) => {
  const raw = JSON.parse(payload) as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(raw).map(([key, value]) => {
      if (typeof value !== "string") {
        return [key, value];
      }
      try {
        return [key, JSON.parse(value)];
      } catch {
        return [key, value];
      }
    })
  );
};

const rehydrateStoredState = async () => {
  const migrateRoot = createAsyncMigrate(mainStoreMigrations, { debug: false });
  const migrateAccounts = createAsyncMigrate(accountsMigrations, { debug: false });
  const root = deserializePersisted(localStorage.getItem("persist:root") ?? "{}") as any;
  const accounts = deserializePersisted(localStorage.getItem("persist:accounts") ?? "{}") as any;

  return {
    root: await migrateRoot(root, VERSION),
    accounts: await migrateAccounts(accounts, VERSION),
  };
};

describe("backup import — invalid payloads", () => {
  it.each([
    ["invalid JSON", "not-json"],
    ["null", null],
    ["array", []],
    ["number", 42],
    ["unrelated object", { hello: "world" }],
    ["accounts without root", { "persist:accounts": "{}" }],
    ["root without accounts", { "persist:root": "{}" }],
  ])("rejects %s", async (_label, value) => {
    await expect(parse(value)).rejects.toThrow(INVALID_BACKUP);
  });

  it("rejects unparseable accounts state", async () => {
    const flat = makeFlatBackup();

    await expect(parse({ ...flat, "persist:accounts": "{" })).rejects.toThrow(INVALID_BACKUP);
  });

  it("rejects unparseable root state", async () => {
    const flat = makeFlatBackup();

    await expect(parse({ ...flat, "persist:root": "{" })).rejects.toThrow(INVALID_BACKUP);
  });

  it("rejects an items value that is not an array", async () => {
    const flat = makeFlatBackup({ accounts: { items: "{}" } });

    await expect(parse(flat)).rejects.toThrow(INVALID_BACKUP);
  });

  it("rejects items that are not objects", async () => {
    const flat = makeFlatBackup({ accounts: { items: JSON.stringify(["not an account"]) } });

    await expect(parse(flat)).rejects.toThrow(INVALID_BACKUP);
  });

  it("rejects invalid hiddenAccounts", async () => {
    const flat = makeFlatBackup({ accounts: { hiddenAccounts: "[1]" } });

    await expect(parse(flat)).rejects.toThrow(INVALID_BACKUP);
  });

  it("rejects a backup with no accounts", async () => {
    const flat = makeFlatBackup({ accounts: { items: "[]" } });

    await expect(parse(flat)).rejects.toThrow(NO_SUPPORTED_ACCOUNTS);
  });
});

describe("backup import — V1", () => {
  it("requires a password", async () => {
    await expect(parse(amamiBackup)).rejects.toThrow(BACKUP_PASSWORD_REQUIRED_ERROR);
    await expect(parse(amamiBackup, "")).rejects.toThrow(BACKUP_PASSWORD_REQUIRED_ERROR);
  });

  it("rejects a wrong password", async () => {
    await expect(parse(amamiBackup, "wrong")).rejects.toThrow(WRONG_PASSWORD);
  });

  it("rejects malformed recovery phrases", async () => {
    const malformed = {
      ...amamiBackup,
      recoveryPhrases: [{ iv: "00", salt: "00", data: "00" }],
    };

    await expect(parse(malformed, PASSWORD)).rejects.toThrow(WRONG_PASSWORD);
  });

  it("rejects a backup without recovery phrases", async () => {
    const empty = { ...amamiBackup, recoveryPhrases: [] };

    await expect(parse(empty, PASSWORD)).rejects.toThrow(NO_SUPPORTED_ACCOUNTS);
  });

  it("restores one account per recovery phrase", async () => {
    const prepared = await parse(amamiBackup, PASSWORD);
    const items = parseItems(prepared);

    expect(items).toEqual([
      expect.objectContaining({
        type: "mnemonic",
        curve: "ed25519",
        derivationPath: "44'/1729'/0'/0'",
        derivationPathTemplate: "44'/1729'/?'/0'",
        label: "Restored account 0",
        isVerified: true,
        address: { type: "implicit", pkh: "tz1TgP2ytShbnaAAc9DLKfHGLsWTgev7HTaF" },
      }),
      expect.objectContaining({
        type: "mnemonic",
        curve: "ed25519",
        derivationPath: "44'/1729'/0'/0'",
        derivationPathTemplate: "44'/1729'/?'/0'",
        label: "Restored account 1",
        isVerified: true,
        address: { type: "implicit", pkh: "tz1UNer1ijeE9ndjzSszRduR3CzX49hoBUB3" },
      }),
    ]);
    expect(items[0].seedFingerPrint).not.toEqual(items[1].seedFingerPrint);
  });

  it("re-encrypts the mnemonics with the current KDF and does not keep them in plaintext", async () => {
    const prepared = await parse(amamiBackup, PASSWORD);
    const seedPhrases = JSON.parse(parseAccounts(prepared).seedPhrases) as Record<
      string,
      EncryptedData
    >;
    const stored = Object.values(seedPhrases);

    expect(stored).toHaveLength(2);
    expect(stored[0].kdf).toEqual(CURRENT_KDF);
    expect(stored[0].cipher).toBe("AES-256-GCM");
    await expect(decrypt(stored[0], PASSWORD)).resolves.toEqual(recoveredPhrases[0]);
    await expect(decrypt(stored[1], PASSWORD)).resolves.toEqual(recoveredPhrases[1]);
    expect(JSON.stringify(prepared)).not.toContain(recoveredPhrases[0].split(" ").slice(0, 4).join(" "));
  });

  it("marks the restored state with the current version", async () => {
    const prepared = await parse(amamiBackup, PASSWORD);

    expect(parseAccounts(prepared)._persist).toEqual(persistMarker());
    expect(parseRoot(prepared)._persist).toEqual(persistMarker());
  });

  it("detects a v1 backup without the version field", async () => {
    const { version: _version, ...withoutVersion } = amamiBackup;

    await expect(parse(withoutVersion, PASSWORD)).resolves.toBeDefined();
  });

  it("normalizes a template with the m/ prefix and falls back to the first template", async () => {
    const encrypted = await encrypt(recoveredPhrases[0], PASSWORD);
    const backup = {
      version: "1.0",
      derivationPaths: ["m/44'/1729'/0'/?'"],
      recoveryPhrases: [encrypted, encrypted],
    };

    const prepared = await parse(backup, PASSWORD);
    const items = parseItems(prepared);

    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      derivationPathTemplate: "44'/1729'/0'/?'",
      derivationPath: "44'/1729'/0'/0'",
    });
    expect(items[1].derivationPathTemplate).toEqual("44'/1729'/0'/?'");
  });
});

describe("backup import — V2.1", () => {
  it("requires a password", async () => {
    await expect(parse(v21Backup)).rejects.toThrow(BACKUP_PASSWORD_REQUIRED_ERROR);
    await expect(parse(v21Backup, "")).rejects.toThrow(BACKUP_PASSWORD_REQUIRED_ERROR);
  });

  it("rejects a wrong password", async () => {
    await expect(parse(v21Backup, "wrong")).rejects.toThrow(WRONG_PASSWORD);
  });

  it("rejects tampered ciphertext", async () => {
    const lastChar = v21Backup.data.slice(-1);
    const tampered = {
      ...v21Backup,
      data: `${v21Backup.data.slice(0, -1)}${lastChar === "0" ? "1" : "0"}`,
    };

    await expect(parse(tampered, v21BackupPassword)).rejects.toThrow(WRONG_PASSWORD);
  });

  it("restores the legacy whole-file encrypted fixture", async () => {
    const prepared = await parse(v21Backup, v21BackupPassword);
    const items = parseItems(prepared);

    expect(items).toEqual([
      expect.objectContaining({
        type: "ledger",
        address: { type: "implicit", pkh: "tz2FMghcbuooCeh2yL6MnK33ywCDksD8x5Q1" },
      }),
    ]);
  });

  it("decrypts legacy blobs without kdf metadata using the V2 defaults", async () => {
    const flat = makeFlatBackup();
    const { kdf: _kdf, cipher: _cipher, ...legacy } = await encrypt(
      JSON.stringify(flat),
      PASSWORD
    );

    const prepared = await parse(legacy, PASSWORD);

    expect(parseItems(prepared)).toHaveLength(1);
  });

  it("rejects an unsupported kdf", async () => {
    const encrypted = await encrypt(JSON.stringify(makeFlatBackup()), PASSWORD);

    await expect(
      parse({ ...encrypted, kdf: { alg: "argon2id", m: 65536, t: 3, p: 1 } }, PASSWORD)
    ).rejects.toThrow(KDF_UNSUPPORTED_ERROR);
  });

  it("rejects an unsupported cipher", async () => {
    const encrypted = await encrypt(JSON.stringify(makeFlatBackup()), PASSWORD);

    await expect(
      parse({ ...encrypted, cipher: "AES-128-CBC" as any }, PASSWORD)
    ).rejects.toThrow("Unsupported cipher");
  });

  it("rejects a payload that is not a JSON object", async () => {
    const notJson = await encrypt("not-json", PASSWORD);
    const notObject = await encrypt("[]", PASSWORD);

    await expect(parse(notJson, PASSWORD)).rejects.toThrow(INVALID_BACKUP);
    await expect(parse(notObject, PASSWORD)).rejects.toThrow(INVALID_BACKUP);
  });

  it("wraps an accounts-only payload with a current empty root", async () => {
    const accountsState = JSON.parse(v2Backup["persist:accounts"]) as Record<string, unknown>;
    const encrypted = await encrypt(JSON.stringify(accountsState), PASSWORD);

    const prepared = await parse(encrypted, PASSWORD);

    expect(parseItems(prepared)).toEqual(JSON.parse(accountsState.items as string));
    expect(parseRoot(prepared)).toEqual({ _persist: persistMarker() });
  });
});

describe("backup import — V2", () => {
  it("does not require a password", async () => {
    const prepared = await parse(v2Backup);

    expect(parseItems(prepared).length).toBeGreaterThan(0);
  });

  it("keeps the state version of a historical backup", async () => {
    const prepared = await parse(v2Backup);

    expect(parsePersistMarker(parseRoot(prepared)._persist)).toEqual({
      version: -1,
      rehydrated: true,
    });
    expect(parsePersistMarker(parseAccounts(prepared)._persist)).toEqual({
      version: -1,
      rehydrated: true,
    });
  });

  it("does not add a state version to old backups without _persist", async () => {
    const prepared = await parse(makeFlatBackup());

    expect(parseRoot(prepared)._persist).toBeUndefined();
    expect(parseAccounts(prepared)._persist).toBeUndefined();
  });

  it("supports the 2.0.0-beta1 version field", async () => {
    const prepared = await parse({ version: "2.0.0-beta1", ...makeFlatBackup() });

    expect(parseItems(prepared)).toHaveLength(1);
  });

  it("drops social accounts and defaultAccount", async () => {
    const social = {
      type: "social",
      label: "Google",
      address: { type: "implicit", pkh: "tz1SocialSocialSocialSocialSocial" },
    };
    const flat = makeFlatBackup({
      accounts: {
        items: JSON.stringify([ledgerAccount, social]),
        defaultAccount: JSON.stringify(ledgerAccount),
        hiddenAccounts: JSON.stringify([social.address.pkh, ledgerAccount.address.pkh]),
      },
    });

    const prepared = await parse(flat);
    const accounts = parseAccounts(prepared);

    expect(parseItems(prepared)).toHaveLength(1);
    expect(accounts.defaultAccount).toBeUndefined();
    expect(JSON.parse(accounts.hiddenAccounts)).toEqual([ledgerAccount.address.pkh]);
  });
});

describe("backup import — V3", () => {
  it("does not require a password", async () => {
    const prepared = await parse(makeV3(makeFlatBackup()));

    expect(parseItems(prepared)).toHaveLength(1);
  });

  it("stamps the current version on backups exported without _persist", async () => {
    const prepared = await parse(makeV3(makeFlatBackup()));

    expect(parseAccounts(prepared)._persist).toEqual(persistMarker());
    expect(parseRoot(prepared)._persist).toEqual(persistMarker());
  });

  it("preserves an older state version so pending migrations still run", async () => {
    const flat = makeFlatBackup({
      accounts: { _persist: persistMarker(17) },
      root: { _persist: persistMarker(17) },
    });

    const prepared = await parse(makeV3(flat));

    expect(parsePersistMarker(parseAccounts(prepared)._persist)).toEqual({
      version: 17,
      rehydrated: true,
    });
    expect(parsePersistMarker(parseRoot(prepared)._persist)).toEqual({
      version: 17,
      rehydrated: true,
    });
  });
});

describe("backup import — restore and rehydrate", () => {
  it("restores a V1 backup and rehydrates without running migrations", async () => {
    restoreBackupFile(await parse(amamiBackup, PASSWORD));
    const { root, accounts } = await rehydrateStoredState();

    expect((accounts as any).items).toHaveLength(2);
    expect(parsePersistMarker((root as any)._persist)).toEqual({
      version: VERSION,
      rehydrated: true,
    });
  });

  it("restores a V2.1 backup and rehydrates a sparse root safely", async () => {
    restoreBackupFile(await parse(v21Backup, v21BackupPassword));
    const { root, accounts } = await rehydrateStoredState();

    expect((accounts as any).items).toHaveLength(1);
    expect((root as any).settings.showDollarAmounts).toBe(true);
  });

  it("restores a V2 backup and runs only the pending migrations", async () => {
    const flat = makeFlatBackup({
      accounts: { _persist: persistMarker(17) },
      root: { _persist: persistMarker(17), settings: "{}" },
    });
    restoreBackupFile(await parse({ version: "2.0.0-beta1", ...flat }));
    const { root, accounts } = await rehydrateStoredState();

    expect((accounts as any).items).toHaveLength(1);
    expect((root as any).settings.showDollarAmounts).toBe(true);
  });

  it("restores a V3 backup and rehydrates without running migrations", async () => {
    const flat = makeFlatBackup({
      accounts: { _persist: persistMarker(), hiddenAccounts: "[]" },
      root: { _persist: persistMarker(), assets: "cached", settings: "{}" },
    });
    restoreBackupFile(await parse(makeV3(flat)));
    const { root, accounts } = await rehydrateStoredState();

    expect((accounts as any).items).toHaveLength(1);
    expect((root as any).assets).toBe("cached");
  });
});
