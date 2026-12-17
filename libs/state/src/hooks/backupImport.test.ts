import {
  type NativeMultisigPendingOperation,
  mockBlsSecretKeyAccount,
  mockNativeMultisigAccount,
} from "@amami/core";
import { amamiBackup, v2Backup } from "@amami/test-utils";
import {
  mockBlsAddress,
  mockBlsProof,
} from "@amami/tezos";

import {
  BACKUP_FORMAT_VERSION,
  BACKUP_FROM_NEWER_VERSION_ERROR,
  type Backup,
  makeVersionedBackup,
  parseBackupFile,
  restoreBackupFile,
} from "./backup";
import { createAsyncMigrate } from "../createAsyncMigrate";
import { VERSION, accountsMigrations, mainStoreMigrations } from "../migrations";

const INVALID_BACKUP = "Invalid backup file.";
const NO_SUPPORTED_ACCOUNTS = "The backup does not contain any supported accounts.";

const parse = (value: unknown) =>
  parseBackupFile(typeof value === "string" ? value : JSON.stringify(value));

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

const socialAccount = {
  type: "social",
  label: "Google",
  address: { type: "implicit", pkh: "tz1SocialSocialSocialSocialSocial" },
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
  ])("rejects %s", (_label, value) => {
    expect(() => parse(value)).toThrow(INVALID_BACKUP);
  });

  it("rejects the Umami whole-file encrypted format", () => {
    expect(() => parse({ iv: "00", salt: "00", data: "00" })).toThrow(INVALID_BACKUP);
  });

  it("rejects the Umami v1 format", () => {
    expect(() => parse(amamiBackup)).toThrow(INVALID_BACKUP);
  });

  it("rejects a crypto-js encrypted payload", () => {
    const cryptoJsBackup = {
      "persist:accounts": JSON.stringify({
        items: JSON.stringify("U2FsdGVkX1encrypted"),
        seedPhrases: JSON.stringify("U2FsdGVkX1encrypted"),
      }),
      "persist:root": JSON.stringify({ contacts: "U2FsdGVkX1encrypted" }),
    };

    expect(() => parse(cryptoJsBackup)).toThrow(INVALID_BACKUP);
  });

  it("rejects unparseable accounts state", () => {
    const flat = makeFlatBackup();

    expect(() => parse({ ...flat, "persist:accounts": "{" })).toThrow(INVALID_BACKUP);
  });

  it("rejects unparseable root state", () => {
    const flat = makeFlatBackup();

    expect(() => parse({ ...flat, "persist:root": "{" })).toThrow(INVALID_BACKUP);
  });

  it("rejects an items value that is not an array", () => {
    const flat = makeFlatBackup({ accounts: { items: "{}" } });

    expect(() => parse(flat)).toThrow(INVALID_BACKUP);
  });

  it("rejects items that are not objects", () => {
    const flat = makeFlatBackup({ accounts: { items: JSON.stringify(["not an account"]) } });

    expect(() => parse(flat)).toThrow(INVALID_BACKUP);
  });

  it("rejects invalid hiddenAccounts", () => {
    const flat = makeFlatBackup({ accounts: { hiddenAccounts: "[1]" } });

    expect(() => parse(flat)).toThrow(INVALID_BACKUP);
  });

  it("rejects a backup with no accounts", () => {
    const flat = makeFlatBackup({ accounts: { items: "[]" } });

    expect(() => parse(flat)).toThrow(NO_SUPPORTED_ACCOUNTS);
  });

  it("accepts a UTF-8 BOM at the start of a V2 file", () => {
    const prepared = parse(`\uFEFF${JSON.stringify(makeFlatBackup())}`);

    expect(parseItems(prepared)).toHaveLength(1);
  });

  it("accepts a UTF-8 BOM at the start of a V3 file", () => {
    const prepared = parse(`\uFEFF${JSON.stringify(makeV3(makeFlatBackup()))}`);

    expect(parseAccounts(prepared)._persist).toEqual(persistMarker());
  });
});

describe("backup import — V2", () => {
  it("does not require a password", () => {
    const prepared = parse(v2Backup);

    expect(parseItems(prepared).length).toBeGreaterThan(0);
  });

  it("keeps the state version of a historical backup", () => {
    const prepared = parse(v2Backup);

    expect(parsePersistMarker(parseRoot(prepared)._persist)).toEqual({
      version: -1,
      rehydrated: true,
    });
    expect(parsePersistMarker(parseAccounts(prepared)._persist)).toEqual({
      version: -1,
      rehydrated: true,
    });
  });

  it("does not add a state version to old backups without _persist", () => {
    const prepared = parse(makeFlatBackup());

    expect(parseRoot(prepared)._persist).toBeUndefined();
    expect(parseAccounts(prepared)._persist).toBeUndefined();
  });

  it("supports the 2.0.0-beta1 version field", () => {
    const prepared = parse({ version: "2.0.0-beta1", ...makeFlatBackup() });

    expect(parseItems(prepared)).toHaveLength(1);
  });

  it("drops social accounts and defaultAccount", () => {
    const flat = makeFlatBackup({
      accounts: {
        items: JSON.stringify([ledgerAccount, socialAccount]),
        defaultAccount: JSON.stringify(ledgerAccount),
        hiddenAccounts: JSON.stringify([socialAccount.address.pkh, ledgerAccount.address.pkh]),
      },
    });

    const prepared = parse(flat);
    const accounts = parseAccounts(prepared);

    expect(parseItems(prepared)).toHaveLength(1);
    expect(accounts.defaultAccount).toBeUndefined();
    expect(JSON.parse(accounts.hiddenAccounts)).toEqual([ledgerAccount.address.pkh]);
  });
});

describe("backup import — V3", () => {
  it("does not require a password", () => {
    const prepared = parse(makeV3(makeFlatBackup()));

    expect(parseItems(prepared)).toHaveLength(1);
  });

  it("stamps the current version on backups exported without _persist", () => {
    const prepared = parse(makeV3(makeFlatBackup()));

    expect(parseAccounts(prepared)._persist).toEqual(persistMarker());
    expect(parseRoot(prepared)._persist).toEqual(persistMarker());
  });

  it("drops social accounts and defaultAccount", () => {
    const flat = makeFlatBackup({
      accounts: {
        items: JSON.stringify([ledgerAccount, socialAccount]),
        defaultAccount: JSON.stringify(ledgerAccount),
        hiddenAccounts: JSON.stringify([socialAccount.address.pkh, ledgerAccount.address.pkh]),
      },
    });

    const prepared = parse(makeV3(flat));
    const accounts = parseAccounts(prepared);

    expect(parseItems(prepared)).toHaveLength(1);
    expect(accounts.defaultAccount).toBeUndefined();
    expect(JSON.parse(accounts.hiddenAccounts)).toEqual([ledgerAccount.address.pkh]);
  });

  it("preserves an older state version so pending migrations still run", () => {
    const flat = makeFlatBackup({
      accounts: { _persist: persistMarker(17) },
      root: { _persist: persistMarker(17) },
    });

    const prepared = parse(makeV3(flat));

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

describe("backup import — future state versions", () => {
  it("rejects a backup whose accounts state comes from a newer version", () => {
    const flat = makeFlatBackup({ accounts: { _persist: persistMarker(VERSION + 1) } });

    expect(() => parse(makeV3(flat))).toThrow(BACKUP_FROM_NEWER_VERSION_ERROR);
  });

  it("rejects a backup whose root state comes from a newer version", () => {
    const flat = makeFlatBackup({ root: { _persist: persistMarker(VERSION + 1) } });

    expect(() => parse(makeV3(flat))).toThrow(BACKUP_FROM_NEWER_VERSION_ERROR);
  });

  it("rejects a V2 backup whose state comes from a newer version", () => {
    const flat = makeFlatBackup({
      accounts: { _persist: persistMarker(VERSION + 1) },
      root: { _persist: persistMarker(VERSION + 1) },
    });

    expect(() => parse(flat)).toThrow(BACKUP_FROM_NEWER_VERSION_ERROR);
  });

  it("accepts a backup at the current version", () => {
    const flat = makeFlatBackup({
      accounts: { _persist: persistMarker(VERSION) },
      root: { _persist: persistMarker(VERSION) },
    });

    expect(() => parse(makeV3(flat))).not.toThrow();
  });
});

describe("backup import — restore and rehydrate", () => {
  it("clears stale password-attempt state but keeps the legacy migration flag", () => {
    localStorage.setItem("passwordAttempts", "3");
    localStorage.setItem("failedDecryptTime", new Date().toISOString());
    localStorage.setItem("user_requirements_nonce", "old");
    localStorage.setItem("migration_to_2_3_5_completed", "true");

    restoreBackupFile(parse(makeFlatBackup()));

    expect(localStorage.getItem("passwordAttempts")).toBeNull();
    expect(localStorage.getItem("failedDecryptTime")).toBeNull();
    expect(localStorage.getItem("user_requirements_nonce")).toBeNull();
    expect(localStorage.getItem("migration_to_2_3_5_completed")).toBe("true");
  });

  it("restores a V2 backup and runs only the pending migrations", async () => {
    const flat = makeFlatBackup({
      accounts: { _persist: persistMarker(17) },
      root: { _persist: persistMarker(17), settings: "{}" },
    });
    restoreBackupFile(parse({ version: "2.0.0-beta1", ...flat }));
    const { root, accounts } = await rehydrateStoredState();

    expect((accounts as any).items).toHaveLength(1);
    expect((root as any).settings.showDollarAmounts).toBe(true);
  });

  it("restores a V3 backup and rehydrates without running migrations", async () => {
    const flat = makeFlatBackup({
      accounts: { _persist: persistMarker(), hiddenAccounts: "[]" },
      root: { _persist: persistMarker(), assets: "cached", settings: "{}" },
    });
    restoreBackupFile(parse(makeV3(flat)));
    const { root, accounts } = await rehydrateStoredState();

    expect((accounts as any).items).toHaveLength(1);
    expect((root as any).assets).toBe("cached");
  });

  it("rehydrates the real historical V2 backup through all migrations", async () => {
    restoreBackupFile(parse(v2Backup));
    const { root, accounts } = await rehydrateStoredState();
    const originalItems = JSON.parse(JSON.parse(v2Backup["persist:accounts"]).items);

    expect((accounts as any).items).toHaveLength(originalItems.length);
    expect((accounts as any).hiddenAccounts).toEqual([]);
    expect((root as any).settings.showDollarAmounts).toBe(true);
  });

  it("restores a V2 backup without _persist and runs all migrations", async () => {
    const flat = makeFlatBackup({ root: { settings: "{}" } });
    restoreBackupFile(parse({ version: "2.0.0-beta1", ...flat }));
    const { root, accounts } = await rehydrateStoredState();

    expect((accounts as any).items).toHaveLength(1);
    expect((accounts as any).hiddenAccounts).toEqual([]);
    expect((root as any).settings.showDollarAmounts).toBe(true);
  });

  it("round-trips a V3 backup with a native multisig proof and pending proposals", async () => {
    const tz4Account = mockBlsSecretKeyAccount("tz4 Address");
    const encryptedSecretKey = { iv: "00", salt: "00", data: "00" };
    const native = mockNativeMultisigAccount(0, {
      proof: mockBlsProof,
      setup: {
        role: "coordinator",
        stage: "share-ready",
        networkName: "shadownet",
        chainId: "NetX",
      },
      proofFragments: { [mockBlsAddress().pkh]: mockBlsProof },
    });
    const pendingProposal: NativeMultisigPendingOperation = {
      id: "request-1",
      multisigAddress: native.address.pkh,
      networkName: "shadownet",
      chainId: "NetX",
      operations: [],
      estimates: [],
      unsignedBytes: "aabbcc",
      watermarkedBytes: "03aabbcc",
      branch: "BLockBranch",
      counter: 1,
      protocol: "Proto",
      createdAt: 1,
      expiresAt: 2,
      wizardStage: "collect-signatures",
      signatureShares: [
        {
          requestId: "request-1",
          participant: mockBlsAddress().pkh,
          signature: mockBlsProof,
        },
      ],
    };
    const multisigsState = {
      items: [native],
      pendingOperations: {},
      pendingProposals: { [native.address.pkh]: [pendingProposal] },
      labelsMap: { [native.address.pkh]: native.label },
    };

    localStorage.setItem(
      "persist:accounts",
      JSON.stringify({
        items: JSON.stringify([tz4Account]),
        seedPhrases: "{}",
        secretKeys: JSON.stringify({
          [tz4Account.address.pkh]: encryptedSecretKey,
        }),
        hiddenAccounts: "[]",
      })
    );
    localStorage.setItem(
      "persist:root",
      JSON.stringify({
        multisigs: JSON.stringify(multisigsState),
        assets: JSON.stringify({ cached: true }),
        settings: JSON.stringify({}),
      })
    );

    const exported = makeVersionedBackup("0.16.0");
    restoreBackupFile(parseBackupFile(JSON.stringify(exported)));
    const { root, accounts } = await rehydrateStoredState();

    expect((accounts as any).items).toEqual([tz4Account]);
    expect((accounts as any).secretKeys).toEqual({
      [tz4Account.address.pkh]: encryptedSecretKey,
    });
    expect((root as any).assets).toBeUndefined();
    expect((root as any).multisigs).toEqual(multisigsState);
    expect((root as any).multisigs.items[0].proof).toEqual(mockBlsProof);
    expect((root as any).multisigs.pendingProposals[native.address.pkh]).toEqual([
      pendingProposal,
    ]);
  });
});
