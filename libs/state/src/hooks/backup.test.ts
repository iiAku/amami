import { CURRENT_KDF, type EncryptedData, decrypt, encrypt } from "@amami/crypto";
import { mockLedgerAccount, mockMnemonicAccount } from "@amami/core";
import { amamiBackup, recoveredPhrases, v21Backup, v21BackupPassword, v2Backup } from "@amami/test-utils";

import {
  BACKUP_FORMAT_VERSION,
  BACKUP_PASSWORD_REQUIRED_ERROR,
  makeVersionedBackup,
  parseBackupFile,
  prepareBackup,
  restoreBackupFile,
  useDownloadBackupFile,
} from "./backup";
import { createAsyncMigrate } from "../createAsyncMigrate";
import { VERSION, accountsMigrations, mainStoreMigrations } from "../migrations";
import { type AmamiStore, makeStore } from "../store";
import { act, addTestAccounts, renderHook } from "../testUtils";

const invalidBackup = {
  invalid: "backup",
  "persist:accounts": "{}",
};

const backup = {
  "persist:accounts":
    '{"items":"[{\\"curve\\":\\"ed25519\\",\\"derivationPath\\":\\"44\'/1729\'/0\'/0\'\\",\\"derivationPathPattern\\":\\"44\'/1729\'/?\'/0\'\\",\\"pk\\":\\"edpkuwYWCugiYG7nMnVUdopFmyc3sbMSiLqsJHTQgGtVhtSdLSw6HG\\",\\"address\\":{\\"type\\":\\"implicit\\",\\"pkh\\":\\"tz1UNer1ijeE9ndjzSszRduR3CzX49hoBUB3\\"},\\"seedFingerPrint\\":\\"5fd091e1\\",\\"label\\":\\"Restored account 0\\",\\"type\\":\\"mnemonic\\"},{\\"curve\\":\\"ed25519\\",\\"derivationPath\\":\\"44\'/1729\'/1\'/0\'\\",\\"derivationPathPattern\\":\\"44\'/1729\'/?\'/0\'\\",\\"pk\\":\\"edpkuDBhPULoNAoQbjDUo6pYdpY5o3DugXo1GAJVQGzGMGFyKUVcKN\\",\\"address\\":{\\"type\\":\\"implicit\\",\\"pkh\\":\\"tz1Te4MXuNYxyyuPqmAQdnKwkD8ZgSF9M7d6\\"},\\"seedFingerPrint\\":\\"5fd091e1\\",\\"label\\":\\"Restored account 1\\",\\"type\\":\\"mnemonic\\"},{\\"curve\\":\\"ed25519\\",\\"derivationPath\\":\\"44\'/1729\'/2\'/0\'\\",\\"derivationPathPattern\\":\\"44\'/1729\'/?\'/0\'\\",\\"pk\\":\\"edpktzYEtcJypEEhzZva7QPc8QcvBuKAsXSmTpR1wFPna3xWB48QDy\\",\\"address\\":{\\"type\\":\\"implicit\\",\\"pkh\\":\\"tz1g7Vk9dxDALJUp4w1UTnC41ssvRa7Q4XyS\\"},\\"seedFingerPrint\\":\\"5fd091e1\\",\\"label\\":\\"Restored account 2\\",\\"type\\":\\"mnemonic\\"},{\\"curve\\":\\"ed25519\\",\\"derivationPath\\":\\"44\'/1729\'/3\'/0\'\\",\\"derivationPathPattern\\":\\"44\'/1729\'/?\'/0\'\\",\\"pk\\":\\"edpkuU8mocvqi2qSB5BunXueNEqV46AU9JzTSno1Njr3h2Waa9kPGh\\",\\"address\\":{\\"type\\":\\"implicit\\",\\"pkh\\":\\"tz1MrbHXHu5dHwWKWsSxP3J57Td4a13T4v21Q\\"},\\"seedFingerPrint\\":\\"5fd091e1\\",\\"label\\":\\"htrthrh\\",\\"type\\":\\"mnemonic\\"},{\\"derivationPath\\":\\"44\'/1729\'/?\'/0\'\\",\\"curve\\":\\"ed25519\\",\\"type\\":\\"ledger\\",\\"pk\\":\\"sppk7ZrrFmeLtGyDchMcGGMv1SDYpNQeexqwem3F3RByWkyWdgAxpy5\\",\\"address\\":{\\"type\\":\\"implicit\\",\\"pkh\\":\\"tz2FMghcbuooCeh2yL6MnK33ywCDksD8x5Q1\\"},\\"label\\":\\"Bahador\\"},{\\"curve\\":\\"ed25519\\",\\"derivationPath\\":\\"44\'/1729\'/4\'/0\'\\",\\"derivationPathPattern\\":\\"44\'/1729\'/?\'/0\'\\",\\"pk\\":\\"edpkv2YM4m3B3X5hDBQUHXzjwSDuwn8yQBdwXk2QLpwTW7XMbJSunM\\",\\"address\\":{\\"type\\":\\"implicit\\",\\"pkh\\":\\"tz1hdGCexsPWGxbCFsPjqAuuJAP2cumXwMxz\\"},\\"seedFingerPrint\\":\\"5fd091e1\\",\\"label\\":\\"12asd\\",\\"type\\":\\"mnemonic\\"},{\\"curve\\":\\"ed25519\\",\\"derivationPath\\":\\"44\'/1729\'/0\'/0\'\\",\\"derivationPathPattern\\":\\"44\'/1729\'/?\'/0\'\\",\\"pk\\":\\"edpkvWu5C4wjmwKvbZu726N4h7SvqfTRaiamB6z8dTvd1qUnE6YQcP\\",\\"address\\":{\\"type\\":\\"implicit\\",\\"pkh\\":\\"tz1cEY5rPtqLMP3K1Bhs2RLfbCi5dpKvP3jL\\"},\\"seedFingerPrint\\":\\"fa3f3982\\",\\"label\\":\\"test\\",\\"type\\":\\"mnemonic\\"},{\\"curve\\":\\"ed25519\\",\\"derivationPath\\":\\"44\'/1729\'/0\'/0\'\\",\\"derivationPathPattern\\":\\"44\'/1729\'/?\'/0\'\\",\\"pk\\":\\"edpkvJ7tLYQXFK5hz1Avs3zgHteNqfhHgowMNgSbv7gk3LePxKvTm1\\",\\"address\\":{\\"type\\":\\"implicit\\",\\"pkh\\":\\"tz1erfq8SCXMhXW1JZe3n4HVUXqF22dVSLm4\\"},\\"seedFingerPrint\\":\\"2263e19b\\",\\"label\\":\\"test2\\",\\"type\\":\\"mnemonic\\"}]", "defaultAccount": "{\\"curve\\":\\"ed25519\\",\\"derivationPath\\":\\"44\'/1729\'/0\'/0\'\\",\\"derivationPathPattern\\":\\"44\'/1729\'/?\'/0\'\\",\\"pk\\":\\"edpkuwYWCugiYG7nMnVUdopFmyc3sbMSiLqsJHTQgGtVhtSdLSw6HG\\",\\"address\\":{\\"type\\":\\"implicit\\",\\"pkh\\":\\"tz1UNer1ijeE9ndjzSszRduR3CzX49hoBUB3\\"},\\"seedFingerPrint\\":\\"5fd091e1\\",\\"label\\":\\"Restored account 0\\",\\"type\\":\\"mnemonic\\"}"  , "seedPhrases":"{\\"5fd091e1\\":{\\"iv\\":\\"9c70b0a3f7aeefd5d73208f0\\",\\"salt\\":\\"4f571e4cfa08d48bd324a0905d964696b715eb23a6845aad499531d4619a89f3\\",\\"data\\":\\"135032f8496ab47cde9df5ea8592ef1058f82a5685fa6a5f9f0431216dedb52533cad4cf62c487eb7422273e3b28622207fd60cc61578f5d808e79113a88fee1ceba1f716bd7405cfc3436e9679fd1bdfa7fd2db7024f0ca65d7c6cc99f7a50f6fe7ecccb801382ffee890e631d6e674bafd12eec8788f332c3c2a3381bc932046ea3f980c0ed6fb85e70560baf5788b4857dd9b1c44240b9b16f8e794a6cbcc2d8de26bbfbd03cc\\"},\\"fa3f3982\\":{\\"iv\\":\\"ee844e48b9166d67411f74c3\\",\\"salt\\":\\"ada9d0a3e82581edeaee4470cd76aeb5484f0b447d92b412ec7c0adb457f493d\\",\\"data\\":\\"60b12fef59cfa410c074d628934c27ca092608e60ab1d8132b205d71a0f2761812207fa3548bdbebf7b2b971dc738d1aad7d06b465e5909d4ec775616cf2e2b7f24c6a1226a1ad34fa74310710bcec42bc42d7e73be4fdc4d58242aa365d8759691dfe800c54905586c122c24a1821e39b58f8375c9daa631e9d78030ad0d6805b6059dafffe3ff0bbe5ab5f42ea4b84e669d14ccabec80ecdde5e60a79266422ef64d7603c34bb73212\\"},\\"2263e19b\\":{\\"iv\\":\\"058a3553f5e2f1abbd0363f2\\",\\"salt\\":\\"399419874d06ec69ec9b8ca761772ed5400961f70139a31edaa95da2cd499990\\",\\"data\\":\\"b6816f2768d99e0dfc9565df1f1ec87ef1299ce00a843c111ef74db0ced475065e369b5b5f36baf1652c7b029f3afc40808ba85b47e1910b0e3b38c523c91d1914a3fb6099e752600d15217f652dc91d8d9be013da5557bcf539924429f82a6567dbe401c0452c277fb41ff0c438926aad7b6c48d388a0ab5ee1f905b28d79ff1f3af49b1749a08043025f508f4035e972f6ae11998afd462218\\"}}"}',
  "persist:root": "{}",
  user_requirements_nonce: "123123123",
};

const mnemonicOnlyBackup = (() => {
  const accounts = JSON.parse(backup["persist:accounts"]);
  delete accounts.defaultAccount;

  return { ...backup, "persist:accounts": JSON.stringify(accounts) };
})();

const ledgerOnlyBackup = (() => {
  const accounts = JSON.parse(backup["persist:accounts"]);
  const items = JSON.parse(accounts.items).filter((account: any) => account.type === "ledger");

  return {
    ...backup,
    "persist:accounts": JSON.stringify({ ...accounts, items: JSON.stringify(items) }),
  };
})();

const getAccountsState = () => JSON.parse(backup["persist:accounts"]) as Record<string, any>;

const withAccounts = (accounts: Record<string, unknown>) => ({
  ...backup,
  "persist:accounts": JSON.stringify(accounts),
});

const socialAccount = {
  type: "social",
  label: "Google",
  address: { type: "implicit", pkh: "tz1SocialSocialSocialSocialSocial" },
};

describe("prepareBackup", () => {
  it("rejects a backup with missing keys", () => {
    expect(() => prepareBackup(invalidBackup)).toThrow("Invalid backup file.");
  });

  it("rejects an accounts state that is not valid JSON", () => {
    expect(() =>
      prepareBackup({ ...backup, "persist:accounts": "not-json" })
    ).toThrow("Invalid backup file.");
  });

  it("rejects an accounts state without items", () => {
    const accounts = getAccountsState();
    delete accounts.items;

    expect(() => prepareBackup(withAccounts(accounts))).toThrow("Invalid backup file.");
  });

  it("rejects an items value that is not an array", () => {
    const accounts = getAccountsState();
    accounts.items = JSON.stringify({ not: "an array" });

    expect(() => prepareBackup(withAccounts(accounts))).toThrow("Invalid backup file.");
  });

  it("accepts a mnemonic-only backup without defaultAccount", () => {
    const prepared = prepareBackup(mnemonicOnlyBackup);

    expect(JSON.parse(prepared["persist:accounts"]).defaultAccount).toBeUndefined();
  });

  it("accepts a ledger-only backup", () => {
    expect(() => prepareBackup(ledgerOnlyBackup)).not.toThrow();
  });

  it("strips defaultAccount", () => {
    const prepared = prepareBackup(backup);

    expect(JSON.parse(prepared["persist:accounts"]).defaultAccount).toBeUndefined();
  });

  it("drops social accounts and their hidden pkhs", () => {
    const accounts = getAccountsState();
    const items = [...JSON.parse(accounts.items), socialAccount];
    const prepared = prepareBackup(
      withAccounts({
        ...accounts,
        items: JSON.stringify(items),
        hiddenAccounts: JSON.stringify([socialAccount.address.pkh, "tz1Visible"]),
      })
    );

    const preparedAccounts = JSON.parse(prepared["persist:accounts"]);

    expect(JSON.parse(preparedAccounts.items)).toHaveLength(items.length - 1);
    expect(JSON.parse(preparedAccounts.hiddenAccounts)).toEqual(["tz1Visible"]);
  });

  it("rejects backups without supported accounts", () => {
    const accounts = getAccountsState();

    expect(() =>
      prepareBackup(withAccounts({ ...accounts, items: JSON.stringify([socialAccount]) }))
    ).toThrow("The backup does not contain any supported accounts.");
  });
});

describe("parseBackupFile", () => {
  it("rejects invalid JSON", async () => {
    await expect(parseBackupFile("not-json")).rejects.toThrow("Invalid backup file.");
  });

  it("parses and prepares a valid backup", async () => {
    const prepared = await parseBackupFile(JSON.stringify(backup));

    expect(prepared["persist:accounts"]).toEqual(prepareBackup(backup)["persist:accounts"]);
  });

  it("parses a real historical version 2 backup", async () => {
    const prepared = await parseBackupFile(JSON.stringify(v2Backup));
    const items = JSON.parse(JSON.parse(prepared["persist:accounts"]).items);

    expect(items.length).toBeGreaterThan(0);
    expect(JSON.parse(prepared["persist:accounts"]).defaultAccount).toBeUndefined();
  });

  it("accepts a version 3 backup", async () => {
    const v3 = { version: 3, createdAt: "2026-12-14T00:00:00.000Z", appVersion: "0.13.0", ...backup };
    const prepared = await parseBackupFile(JSON.stringify(v3));
    const { _persist, ...accounts } = JSON.parse(prepared["persist:accounts"]);

    expect(accounts).toEqual(JSON.parse(prepareBackup(backup)["persist:accounts"]));
    expect(_persist).toEqual(JSON.stringify({ version: VERSION, rehydrated: true }));
  });
});

describe("parseBackupFile legacy encrypted formats", () => {
  it("asks for a password on an encrypted whole-file backup", async () => {
    await expect(parseBackupFile(JSON.stringify(v21Backup))).rejects.toThrow(
      BACKUP_PASSWORD_REQUIRED_ERROR
    );
  });

  it("restores an encrypted whole-file backup", async () => {
    const prepared = await parseBackupFile(
      JSON.stringify(v21Backup),
      v21BackupPassword
    );
    const items = JSON.parse(JSON.parse(prepared["persist:accounts"]).items);

    expect(items).toHaveLength(1);
    expect(items[0].address.pkh).toEqual("tz2FMghcbuooCeh2yL6MnK33ywCDksD8x5Q1");
  });

  it("rejects an encrypted whole-file backup with a wrong password", async () => {
    await expect(
      parseBackupFile(JSON.stringify(v21Backup), "wrong")
    ).rejects.toThrow("Invalid password");
  });

  it("accepts a payload that only contains the accounts state", async () => {
    const accountsState = JSON.parse(backup["persist:accounts"]);
    const encrypted = await encrypt(JSON.stringify(accountsState), "password");
    const prepared = await parseBackupFile(JSON.stringify(encrypted), "password");

    expect(JSON.parse(prepared["persist:accounts"]).items).toEqual(accountsState.items);
  });

  it("asks for a password on a v1 backup", async () => {
    await expect(parseBackupFile(JSON.stringify(amamiBackup))).rejects.toThrow(
      BACKUP_PASSWORD_REQUIRED_ERROR
    );
  });

  it("restores v1 recovery phrases as mnemonic accounts", async () => {
    const prepared = await parseBackupFile(JSON.stringify(amamiBackup), "password");
    const accounts = JSON.parse(prepared["persist:accounts"]);
    const items = JSON.parse(accounts.items);
    const seedPhrases = JSON.parse(accounts.seedPhrases) as Record<string, EncryptedData>;

    expect(items).toHaveLength(2);
    expect(items.map((item: any) => item.address.pkh)).toEqual([
      "tz1TgP2ytShbnaAAc9DLKfHGLsWTgev7HTaF",
      "tz1UNer1ijeE9ndjzSszRduR3CzX49hoBUB3",
    ]);
    expect(items.map((item: any) => item.derivationPathTemplate)).toEqual([
      "44'/1729'/?'/0'",
      "44'/1729'/?'/0'",
    ]);
    expect(items.every((item: any) => item.type === "mnemonic" && item.isVerified)).toBe(true);
    expect(items.every((item: any) => seedPhrases[item.seedFingerPrint])).toBe(true);

    const stored = Object.values(seedPhrases);
    expect(stored[0].kdf).toEqual(CURRENT_KDF);
    await expect(decrypt(stored[0], "password")).resolves.toEqual(recoveredPhrases[0]);
    await expect(decrypt(stored[1], "password")).resolves.toEqual(recoveredPhrases[1]);
  });
});

describe("restoreBackupFile", () => {
  it("writes only the backup keys", () => {
    restoreBackupFile(prepareBackup({ ...backup, extra: "ignored" }));

    expect(vi.mocked(localStorage.setItem).mock.calls.map(([key]) => key)).toEqual([
      "persist:accounts",
      "persist:root",
    ]);
    expect(localStorage.removeItem).toHaveBeenCalledWith("user_requirements_nonce");
  });

  it("removes the legacy nonce", () => {
    restoreBackupFile(prepareBackup(backup));

    expect(localStorage.removeItem).toHaveBeenCalledWith("user_requirements_nonce");
    expect(localStorage.setItem).not.toHaveBeenCalledWith(
      "user_requirements_nonce",
      expect.anything()
    );
  });
});

describe("useDownloadBackupFile", () => {
  vi.setSystemTime(new Date("2025-02-28T02:05:01.000Z"));
  const mockAccounts = [
    mockMnemonicAccount(0, { isVerified: true }),
    mockMnemonicAccount(1, { isVerified: false }),
    mockMnemonicAccount(2, { isVerified: true }),
    mockLedgerAccount(4),
  ];

  let store: AmamiStore;
  beforeEach(() => {
    store = makeStore();
    addTestAccounts(store, mockAccounts);
  });

  it("downloads a versioned state backup", async () => {
    const linkMock: any = { click: vi.fn() };

    localStorage.setItem("persist:accounts", backup["persist:accounts"]);
    localStorage.setItem("persist:root", backup["persist:root"]);
    localStorage.setItem("user_requirements_nonce", backup["user_requirements_nonce"]);

    const {
      result: { current: downloadBackupFile },
    } = renderHook(() => useDownloadBackupFile("0.13.0"), {
      store,
    });

    vi.spyOn(document, "createElement").mockReturnValueOnce(linkMock as any);

    await act(() => downloadBackupFile());

    expect(linkMock.download).toEqual("AmamiBackup_2025-02-28.json");
    expect(linkMock.click).toHaveBeenCalledTimes(1);

    const href: string = linkMock.href;
    expect(href.startsWith("data:text/json;charset=utf-8,")).toBe(true);
    const data = JSON.parse(decodeURIComponent(href.replace("data:text/json;charset=utf-8,", "")));

    expect(data).toEqual({
      version: BACKUP_FORMAT_VERSION,
      createdAt: expect.any(String),
      appVersion: "0.13.0",
      "persist:accounts": expect.any(String),
      "persist:root": expect.any(String),
    });
    const storedAccounts = JSON.parse(data["persist:accounts"]);
    const storedRoot = JSON.parse(data["persist:root"]);
    expect(storedAccounts._persist).toEqual(JSON.stringify({ version: VERSION, rehydrated: true }));
    expect(storedRoot._persist).toEqual(JSON.stringify({ version: VERSION, rehydrated: true }));
    delete storedAccounts._persist;
    delete storedRoot._persist;
    expect(storedAccounts).toEqual(JSON.parse(backup["persist:accounts"]));
    expect(storedRoot).toEqual(JSON.parse(backup["persist:root"]));
  });

  it("flushes persistence before reading the storage", async () => {
    const flush = vi.fn().mockResolvedValue(undefined);
    const linkMock: any = { click: vi.fn() };

    const {
      result: { current: downloadBackupFile },
    } = renderHook(() => useDownloadBackupFile("0.13.0", flush), { store });

    vi.spyOn(document, "createElement").mockReturnValueOnce(linkMock as any);

    await act(() => downloadBackupFile());

    expect(flush).toHaveBeenCalledTimes(1);
    expect(flush.mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(localStorage.getItem).mock.invocationCallOrder[0]
    );
  });

  it("prunes cached slices and stamps the current state version", () => {
    localStorage.setItem(
      "persist:accounts",
      JSON.stringify({ items: "[]", seedPhrases: "{}", _persist: { version: 10 } })
    );
    localStorage.setItem(
      "persist:root",
      JSON.stringify({
        assets: "big",
        tokens: "big",
        errors: "log",
        protocolSettings: "{}",
        session: "{}",
        _persist: { version: 10 },
        multisigs: "keep",
        networks: "keep",
      })
    );

    const result = makeVersionedBackup("0.13.0");

    expect(JSON.parse(result["persist:accounts"]!)).toEqual({
      items: "[]",
      seedPhrases: "{}",
      _persist: JSON.stringify({ version: VERSION, rehydrated: true }),
    });
    expect(JSON.parse(result["persist:root"]!)).toEqual({
      multisigs: "keep",
      networks: "keep",
      _persist: JSON.stringify({ version: VERSION, rehydrated: true }),
    });
  });
});

describe("state version of restored backups", () => {
  const setStoredState = () => {
    const items = [
      {
        curve: "ed25519",
        derivationPath: "44'/1729'/?'/0'",
        derivationPathTemplate: "44'/1729'/?'/0'",
        type: "ledger",
        pk: "sppk7ZrrFmeLtGyDchMcGGMv1SDYpNQeexqwem3F3RByWkyWdgAxpy5",
        address: { type: "implicit", pkh: "tz2FMghcbuooCeh2yL6MnK33ywCDksD8x5Q1" },
        label: "Ledger",
      },
    ];
    localStorage.setItem(
      "persist:accounts",
      JSON.stringify({ items: JSON.stringify(items), seedPhrases: "{}" })
    );
    localStorage.setItem(
      "persist:root",
      JSON.stringify({
        assets: "big",
        multisigs: { labelsMap: {} },
        networks: { current: { name: "mainnet" }, available: [] },
      })
    );
  };

  it("rehydrates a v3 backup without running any migration", async () => {
    setStoredState();
    const prepared = await parseBackupFile(JSON.stringify(makeVersionedBackup("0.13.0")));
    // Simulate redux-persist deserializing every stored value.
    const deserialize = (payload: string) =>
      Object.fromEntries(
        Object.entries(JSON.parse(payload)).map(([key, value]) => [
          key,
          typeof value === "string" ? JSON.parse(value) : value,
        ])
      );
    const root = deserialize(prepared["persist:root"]) as any;
    const accounts = deserialize(prepared["persist:accounts"]) as any;

    const migrateRoot = createAsyncMigrate(mainStoreMigrations, { debug: false });
    const migrateAccounts = createAsyncMigrate(accountsMigrations, { debug: false });

    // Versions match → createAsyncMigrate returns the same object untouched.
    await expect(migrateRoot(root, VERSION)).resolves.toBe(root);
    await expect(migrateAccounts(accounts, VERSION)).resolves.toBe(accounts);
  });

  it("stamps the current version on v3 backups exported without _persist", async () => {
    const v3 = {
      version: BACKUP_FORMAT_VERSION,
      createdAt: "2026-12-14T00:00:00.000Z",
      appVersion: "0.13.0",
      ...backup,
    };
    const prepared = await parseBackupFile(JSON.stringify(v3));

    const expected = JSON.stringify({ version: VERSION, rehydrated: true });
    expect(JSON.parse(prepared["persist:accounts"])._persist).toEqual(expected);
    expect(JSON.parse(prepared["persist:root"])._persist).toEqual(expected);
  });

  it("keeps the state version of older backups", async () => {
    const prepared = await parseBackupFile(JSON.stringify(v2Backup));

    expect(JSON.parse(JSON.parse(prepared["persist:root"])._persist)).toEqual({
      version: -1,
      rehydrated: true,
    });
    expect(JSON.parse(JSON.parse(prepared["persist:accounts"])._persist)).toEqual({
      version: -1,
      rehydrated: true,
    });
  });

  it("marks a restored v1 backup with the current version", async () => {
    const prepared = await parseBackupFile(JSON.stringify(amamiBackup), "password");
    const expected = JSON.stringify({ version: VERSION, rehydrated: true });

    expect(JSON.parse(prepared["persist:accounts"])._persist).toEqual(expected);
    expect(JSON.parse(prepared["persist:root"])._persist).toEqual(expected);
  });
});
