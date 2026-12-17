import { mockLedgerAccount, mockMnemonicAccount, mockSecretKeyAccount } from "@amami/core";
import { SHADOWNET, mockBlsAddress, mockBlsAddressB, mockContractAddress, mockImplicitAddress } from "@amami/tezos";
import { NetworkType } from "@tezos-x/octez.connect-wallet";
import { produce } from "immer";

import { VERSION, accountsMigrations, mainStoreMigrations } from "./migrations";

describe("migrations", () => {
  describe("main migrations", () => {
    test("0", () => {
      expect(mainStoreMigrations[0]({ multisigs: {} })).toEqual({ multisigs: { labelsMap: {} } });
    });

    test("5", () => {
      expect(
        mainStoreMigrations[5]({
          assets: { transfers: { tez: "something" } },
        })
      ).toEqual({ assets: { transfers: {} } });
    });

    // Left here for history
    // Doesn't work because of the way vi.mock works with ES modules
    // Used to work with CJS modules
    // test("6", async () => {
    //   const implicitPkh = mockImplicitAddress(0).pkh;
    //   const mainnetPkh = mockContractAddress(0).pkh;
    //   const ghostnetPkh = mockContractAddress(1).pkh;
    //   const absentPkh = mockContractAddress(2).pkh;

    //   vi.mocked(getNetworksForContracts).mockResolvedValue(
    //     new Map([
    //       [mainnetPkh, "mainnet"],
    //       [ghostnetPkh, "ghostnet"],
    //     ])
    //   );

    //   const migratedStore = await mainStoreMigrations[6]({
    //     networks: {
    //       current: [GHOSTNET],
    //       available: [MAINNET, GHOSTNET],
    //     },
    //     contacts: {
    //       [implicitPkh]: { name: "Implicit Contact", pkh: implicitPkh },
    //       [mainnetPkh]: { name: "Mainnet Contact", pkh: mainnetPkh },
    //       [ghostnetPkh]: { name: "Ghostnet Contact", pkh: ghostnetPkh },
    //       [absentPkh]: { name: "Absent Contact", pkh: absentPkh },
    //     },
    //   });

    //   expect(getNetworksForContracts).toHaveBeenCalledTimes(1);
    //   expect(getNetworksForContracts).toHaveBeenCalledWith(
    //     [MAINNET, GHOSTNET],
    //     [mainnetPkh, ghostnetPkh, absentPkh]
    //   );
    //   await waitFor(() =>
    //     expect(migratedStore).toEqual({
    //       networks: {
    //         current: [GHOSTNET],
    //         available: [MAINNET, GHOSTNET],
    //       },
    //       contacts: {
    //         [implicitPkh]: { name: "Implicit Contact", pkh: implicitPkh, network: undefined },
    //         [mainnetPkh]: { name: "Mainnet Contact", pkh: mainnetPkh, network: "mainnet" },
    //         [ghostnetPkh]: { name: "Ghostnet Contact", pkh: ghostnetPkh, network: "ghostnet" },
    //       },
    //     })
    //   );
    // });

    test("7", () => {
      const initialState = {
        assets: {
          blockLevel: 5,
          balances: {
            mutez: {
              [mockImplicitAddress(0).pkh]: 0,
              [mockImplicitAddress(1).pkh]: 1,
            },
            tokens: {
              [mockImplicitAddress(0).pkh]: [],
            },
          },
          delegationLevels: {
            [mockImplicitAddress(1).pkh]: 1,
          },
        },
      };
      expect(mainStoreMigrations[7](initialState)).toEqual({
        assets: { accountStates: {}, block: { level: 5 } },
      });
    });

    describe("9", () => {
      const migration = mainStoreMigrations[9];

      it("should update rpcUrl for mainnet", () => {
        const initialState = {
          networks: {
            current: { name: "mainnet", rpcUrl: "" },
            available: [
              { name: "mainnet", rpcUrl: "" },
              { name: "ghostnet", rpcUrl: "" },
              { name: "testnet", rpcUrl: "" },
            ],
          },
        };

        const expectedState = {
          networks: {
            current: { name: "mainnet", rpcUrl: "https://mainnet.tezos.ecadinfra.com" },
            available: [
              { name: "mainnet", rpcUrl: "https://mainnet.tezos.ecadinfra.com" },
              { name: "ghostnet", rpcUrl: "https://ghostnet.tezos.ecadinfra.com" },
              { name: "testnet", rpcUrl: "" }, // Unchanged
            ],
          },
        };

        const migratedState = produce(initialState, (draft: any) => migration(draft));

        expect(migratedState).toEqual(expectedState);
      });

      it("should update rpcUrl for ghostnet", () => {
        const initialState = {
          networks: {
            current: { name: "ghostnet", rpcUrl: "" },
            available: [
              { name: "mainnet", rpcUrl: "" },
              { name: "ghostnet", rpcUrl: "" },
              { name: "testnet", rpcUrl: "" },
            ],
          },
        };

        const expectedState = {
          networks: {
            current: { name: "ghostnet", rpcUrl: "https://ghostnet.tezos.ecadinfra.com" },
            available: [
              { name: "mainnet", rpcUrl: "https://mainnet.tezos.ecadinfra.com" },
              { name: "ghostnet", rpcUrl: "https://ghostnet.tezos.ecadinfra.com" },
              { name: "testnet", rpcUrl: "" }, // Unchanged
            ],
          },
        };

        const migratedState = produce(initialState, (draft: any) => migration(draft));

        expect(migratedState).toEqual(expectedState);
      });
    });

    describe("11", () => {
      const migration = mainStoreMigrations[11];

      it("replaces ghostnet with shadownet and fixes the mainnet RPC", () => {
        const initialState = {
          networks: {
            current: { name: "ghostnet", rpcUrl: "https://ghostnet.tezos.ecadinfra.com" },
            available: [
              { name: "mainnet", rpcUrl: "https://mainnet.tezos.ecadinfra.com" },
              { name: "ghostnet", rpcUrl: "https://ghostnet.tezos.ecadinfra.com" },
              { name: "testnet", rpcUrl: "" },
            ],
          },
        };

        const migratedState: any = migration(initialState);

        expect(migratedState.networks.current).toEqual(SHADOWNET);
        expect(migratedState.networks.available).toEqual([
          { name: "mainnet", rpcUrl: "https://rpc.tzbeta.net" },
          SHADOWNET,
          { name: "testnet", rpcUrl: "" }, // Unchanged
        ]);
      });

      it("keeps a custom mainnet RPC and non-ghostnet current network", () => {
        const initialState = {
          networks: {
            current: { name: "mainnet", rpcUrl: "https://my-own-rpc.example.com" },
            available: [{ name: "mainnet", rpcUrl: "https://my-own-rpc.example.com" }],
          },
        };

        const migratedState: any = migration(initialState);

        expect(migratedState.networks.current.rpcUrl).toEqual("https://my-own-rpc.example.com");
        expect(migratedState.networks.available).toEqual([
          { name: "mainnet", rpcUrl: "https://my-own-rpc.example.com" },
        ]);
      });

      it("drops ghostnet instead of duplicating an existing shadownet", () => {
        const initialState = {
          networks: {
            current: { name: "mainnet", rpcUrl: "https://rpc.tzbeta.net" },
            available: [
              { name: "mainnet", rpcUrl: "https://rpc.tzbeta.net" },
              SHADOWNET,
              { name: "ghostnet", rpcUrl: "https://ghostnet.tezos.ecadinfra.com" },
            ],
          },
        };

        const migratedState: any = migration(initialState);

        expect(migratedState.networks.available).toEqual([
          { name: "mainnet", rpcUrl: "https://rpc.tzbeta.net" },
          SHADOWNET,
        ]);
      });
    });

    test("17 resets legacy beacon permissions", () => {
      const state = {
        beacon: {
          dAppId: {
            accountPkh: mockImplicitAddress(0).pkh,
            networkType: NetworkType.MAINNET,
          },
        },
      };

      expect(mainStoreMigrations[17](state)).toEqual({
        beacon: {
          dAppId: {
            accountPkh: mockImplicitAddress(0).pkh,
            networkType: NetworkType.MAINNET,
            networkName: NetworkType.MAINNET,
            scopes: [],
          },
        },
      });
    });

    test("18", () => {
      expect(mainStoreMigrations[18]({ settings: {} })).toEqual({
        settings: { showDollarAmounts: true },
      });
    });

    test("19 is a no-op for legacy ciphertexts", () => {
      const state = { settings: {} };

      expect(mainStoreMigrations[19](state)).toEqual(state);
    });

    test("20 drops the network field from contacts", () => {
      const implicitPkh = mockImplicitAddress(0).pkh;
      const contractPkh = mockContractAddress(0).pkh;

      expect(
        mainStoreMigrations[20]({
          contacts: {
            [implicitPkh]: { name: "Implicit", pkh: implicitPkh },
            [contractPkh]: { name: "Contract", pkh: contractPkh, network: "mainnet" },
          },
        })
      ).toEqual({
        contacts: {
          [implicitPkh]: { name: "Implicit", pkh: implicitPkh },
          [contractPkh]: { name: "Contract", pkh: contractPkh },
        },
      });

      expect(mainStoreMigrations[20]({})).toEqual({});
    });

    test("22 marks legacy pending proposals for signature collection and tolerates sparse roots", () => {
      expect(
        mainStoreMigrations[22]({
          multisigs: {
            pendingProposals: {
              tz4addr: [{ id: "request-1" }, { id: "request-2", wizardStage: "share-request" }],
              broken: null,
            },
          },
        })
      ).toEqual({
        multisigs: {
          pendingProposals: {
            tz4addr: [
              { id: "request-1", wizardStage: "collect-signatures" },
              { id: "request-2", wizardStage: "share-request" },
            ],
            broken: null,
          },
        },
      });
      expect(mainStoreMigrations[22]({})).toEqual({
        multisigs: { pendingProposals: {} },
      });
    });

    test("23 removes legacy proposals that cannot build a request and tags legacy shares", () => {
      const migrate = mainStoreMigrations[23];
      expect(migrate).toBeTypeOf("function");

      const pkh = mockBlsAddress().pkh;
      const legacyShare = {
        participant: mockBlsAddressB().pkh,
        signature: "BLsigLegacyShare",
      };
      const kept = {
        id: "keep",
        chainId: "NetX",
        createdAt: 1,
        expiresAt: 100,
        signatureShares: [legacyShare],
      };
      const missingExpiry = {
        id: "missing-expiry",
        chainId: "NetX",
        createdAt: 1,
        signatureShares: [],
      };
      const missingChain = {
        id: "missing-chain",
        createdAt: 1,
        expiresAt: 100,
        signatureShares: [],
      };

      expect(
        migrate({
          multisigs: {
            pendingProposals: {
              [pkh]: [kept, missingExpiry, missingChain],
              broken: null,
            },
          },
        })
      ).toEqual({
        multisigs: {
          pendingProposals: {
            [pkh]: [
              {
                ...kept,
                signatureShares: [
                  { ...legacyShare, requestId: kept.id },
                ],
              },
            ],
            broken: null,
          },
        },
      });
      expect(migrate({})).toEqual({
        multisigs: { pendingProposals: {} },
      });
      expect(VERSION).toBeGreaterThanOrEqual(23);
    });

    test("5 and 7 tolerate a pruned root without assets", () => {
      const state = { multisigs: {}, networks: {} };

      expect(mainStoreMigrations[5](state)).toEqual(state);
      expect(mainStoreMigrations[7](state)).toEqual(state);
    });

    test("all migrations can run on a sparse root", async () => {
      let state: any = {};
      for (let version = 0; version <= VERSION; version++) {
        state = await mainStoreMigrations[version](state);
      }

      expect(state.settings.showDollarAmounts).toBe(true);
    });

    test("both stores define a migration for every version up to VERSION", () => {
      for (let version = 0; version <= VERSION; version++) {
        expect(mainStoreMigrations[version]).toBeTypeOf("function");
        expect(accountsMigrations[version]).toBeTypeOf("function");
      }
    });
  });

  describe("account migrations", () => {
    test("2", () => {
      expect(
        accountsMigrations[2]({ items: [{ ...mockSecretKeyAccount(0), curve: undefined }] })
      ).toEqual({
        items: [
          {
            ...mockSecretKeyAccount(0),
            curve: "ed25519",
          },
        ],
      });
    });

    test("4", () => {
      const ledgerAcc = { ...mockLedgerAccount(0), derivationPathTemplate: undefined };
      const ledgerAccWithLongPath = {
        ...mockLedgerAccount(1),
        derivationPath: "44'/1729'/0'/0'/0'",
        derivationPathTemplate: undefined,
      };
      const ledgerAccWithDerivationTemplate = {
        ...mockLedgerAccount(2),
        derivationPathTemplate: "44'/1729'/0'/?'/0'",
      };
      const ledgerAccWithCustomDerivationPath = {
        ...mockLedgerAccount(3),
        derivationPath: "44'/1729'/0'/123'",
        derivationPathTemplate: undefined,
      };
      const nonLedgerAcc = mockMnemonicAccount(4);
      expect(
        accountsMigrations[4]({
          items: [
            ledgerAcc,
            ledgerAccWithLongPath,
            ledgerAccWithDerivationTemplate,
            ledgerAccWithCustomDerivationPath,
            nonLedgerAcc,
          ],
        })
      ).toEqual({
        items: [
          {
            ...ledgerAcc,
            derivationPathTemplate: "44'/1729'/?'/0'",
          },
          {
            ...ledgerAccWithLongPath,
            derivationPathTemplate: "44'/1729'/?'/0'/0'",
          },
          ledgerAccWithDerivationTemplate,
          {
            ...ledgerAccWithCustomDerivationPath,
            derivationPathTemplate: undefined, // cannot guess
          },
          nonLedgerAcc,
        ],
      });
    });
  });

  test("13 adds the hidden accounts list", () => {
    expect(accountsMigrations[13]({ items: [] })).toEqual({ items: [], hiddenAccounts: [] });
  });

  test("19 is a no-op for legacy ciphertexts", () => {
    const state = { items: [] };

    expect(accountsMigrations[19](state)).toEqual(state);
  });

  test("all migrations can run on a minimal accounts state", async () => {
    let state: any = { items: [] };
    for (let version = 0; version <= VERSION; version++) {
      state = await accountsMigrations[version](state);
    }

    expect(state.items).toEqual([]);
    expect(state.hiddenAccounts).toEqual([]);
  });

  test("8", () => {
    expect(
      accountsMigrations[8]({
        items: [
          mockMnemonicAccount(0, { isVerified: false }),
          mockMnemonicAccount(1, { isVerified: false }),
          { ...mockSecretKeyAccount(2), isVerified: false },
        ],
      })
    ).toEqual({
      items: [
        mockMnemonicAccount(0, { isVerified: true }),
        mockMnemonicAccount(1, { isVerified: true }),
        { ...mockSecretKeyAccount(2), isVerified: false },
      ],
    });
  });
});
