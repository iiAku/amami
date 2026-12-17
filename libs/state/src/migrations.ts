import { getNetworksForContracts } from "@amami/multisig";
import { SHADOWNET, isValidContractPkh, isValidImplicitPkh } from "@amami/tezos";
import { produce } from "immer";
import { fromPairs, identity } from "@amami/utils";

export const VERSION = 23;

export const mainStoreMigrations = {
  0: (state: any) =>
    produce(state, (draft: any) => {
      draft.multisigs ??= {};
      draft.multisigs.labelsMap = {};
    }),
  1: identity,
  2: identity,
  3: (state: any) =>
    produce(state, (draft: any) => {
      if (!draft.networks) {
        return;
      }
      if (draft.networks.current.name === "ghostnet") {
        draft.networks.current.buyTezUrl = "https://faucet.ghostnet.teztnets.com/";
      }
      for (const network of draft.networks.available) {
        if (network.name === "ghostnet") {
          network.buyTezUrl = "https://faucet.ghostnet.teztnets.com/";
          break;
        }
      }
    }),
  4: identity,
  5: (state: any) =>
    produce(state, (draft: any) => {
      // `assets` may be missing in pruned backups.
      delete draft.assets?.transfers?.["tez"];
    }),
  6: async (state: any) => {
    // `contacts` and `networks` may be missing in sparse/pruned backups.
    const contacts = state.contacts ?? {};
    const implicitAccounts = Object.values(contacts)
      .filter((contact: any) => isValidImplicitPkh(contact.pkh))
      .map((contact: any) => [contact.pkh, { ...contact, network: undefined }]);

    const contractPkhs = Object.values(contacts)
      .filter((contact: any) => isValidContractPkh(contact.pkh))
      .map((contact: any) => contact.pkh);

    const contractsWithNetworks = await getNetworksForContracts(
      state.networks?.available ?? [],
      contractPkhs
    );
    const contractAccounts = [...contractsWithNetworks.entries()].map(([pkh, network]) => [
      pkh,
      { ...contacts[pkh], network },
    ]);

    return produce(state, (draft: any) => {
      draft.contacts = fromPairs([...implicitAccounts, ...contractAccounts]);
    });
  },
  7: (state: any) =>
    produce(state, (draft: any) => {
      // `assets` may be missing in pruned backups.
      if (!draft.assets) {
        return;
      }

      draft.assets.accountStates = {};
      draft.assets.block = { level: draft.assets.blockLevel };
      delete draft.assets["blockLevel"];
      delete draft.assets["balances"];
      delete draft.assets["delegationLevels"];
    }),
  8: identity,
  9: (state: any) =>
    produce(state, (draft: any) => {
      if (!draft.networks) {
        return;
      }
      if (draft.networks.current.name === "mainnet") {
        draft.networks.current.rpcUrl = "https://mainnet.tezos.ecadinfra.com";
      } else if (draft.networks.current.name === "ghostnet") {
        draft.networks.current.rpcUrl = "https://ghostnet.tezos.ecadinfra.com";
      }
      for (const network of draft.networks.available) {
        if (network.name === "mainnet") {
          network.rpcUrl = "https://mainnet.tezos.ecadinfra.com";
        } else if (network.name === "ghostnet") {
          network.rpcUrl = "https://ghostnet.tezos.ecadinfra.com";
        }
      }
    }),
  10: identity,
  // ghostnet and the ecadinfra RPCs were shut down in May 2026 — move users to
  // shadownet and the tzbeta mainnet RPC
  11: (state: any) =>
    produce(state, (draft: any) => {
      if (!draft.networks) {
        return;
      }
      const fixMainnetRpc = (network: any) => {
        if (network.name === "mainnet" && network.rpcUrl?.includes("ecadinfra")) {
          network.rpcUrl = "https://rpc.tzbeta.net";
        }
      };

      const hasShadownet = draft.networks.available.some((n: any) => n.name === "shadownet");
      draft.networks.available = draft.networks.available.flatMap((network: any) => {
        if (network.name === "ghostnet") {
          return hasShadownet ? [] : [SHADOWNET];
        }
        fixMainnetRpc(network);
        return [network];
      });

      if (draft.networks.current.name === "ghostnet") {
        draft.networks.current = SHADOWNET;
      } else {
        fixMainnetRpc(draft.networks.current);
      }
    }),
  12: identity,
  13: identity,
  14: identity,
  15: identity,
  16: identity,
  17: (state: any) =>
    produce(state, (draft: any) => {
      draft.beacon ??= {};

      Object.values(draft.beacon).forEach((connection: any) => {
        connection.scopes = [];
        connection.networkName = connection.networkType;
      });
    }),
  18: (state: any) =>
    produce(state, (draft: any) => {
      draft.settings ??= {};
      draft.settings.showDollarAmounts = true;
    }),
  // EncryptedData gained optional `kdf`/`cipher` fields. Old blobs stay valid
  // without them, so no data transformation is needed.
  19: identity,
  // Contacts are global now: drop the per-network scope saved for KT1 contacts.
  20: (state: any) =>
    produce(state, (draft: any) => {
      if (!draft.contacts) {
        return;
      }

      Object.keys(draft.contacts).forEach(pkh => {
        const contact = draft.contacts[pkh];
        draft.contacts[pkh] = { name: contact.name, pkh: contact.pkh ?? pkh };
      });
    }),
  // Native multisigs store their local signing requests separately from the
  // contract pending operations fetched from the indexer.
  21: (state: any) =>
    produce(state, (draft: any) => {
      draft.multisigs ??= {};
      draft.multisigs.pendingProposals ??= {};
    }),
  // Native multisig wizards persist their progress and pending request stage.
  // Legacy accounts keep deriving their setup status from `proof`, and legacy
  // proposals resume at the signature collection step.
  22: (state: any) =>
    produce(state, (draft: any) => {
      draft.multisigs ??= {};
      draft.multisigs.pendingProposals ??= {};

      Object.values(draft.multisigs.pendingProposals).forEach((proposals: any) => {
        if (!Array.isArray(proposals)) {
          return;
        }
        proposals.forEach((proposal: any) => {
          if (proposal && proposal.wizardStage === undefined) {
            proposal.wizardStage = "collect-signatures";
          }
        });
      });
    }),
  // Legacy native signing requests without chain ID or expiry cannot build a
  // signable packet, and their signature shares predate `requestId`.
  23: (state: any) =>
    produce(state, (draft: any) => {
      draft.multisigs ??= {};
      draft.multisigs.pendingProposals ??= {};

      Object.entries(draft.multisigs.pendingProposals).forEach(
        ([address, proposals]: [string, any]) => {
          if (!Array.isArray(proposals)) {
            return;
          }
          const validProposals = proposals.filter(
            (proposal: any) =>
              proposal &&
              typeof proposal.chainId === "string" &&
              !!proposal.chainId.trim() &&
              typeof proposal.expiresAt === "number" &&
              Number.isFinite(proposal.expiresAt)
          );
          validProposals.forEach((proposal: any) => {
            if (!Array.isArray(proposal.signatureShares)) {
              return;
            }
            proposal.signatureShares = proposal.signatureShares.map((share: any) => {
              if (
                share &&
                typeof share === "object" &&
                share.requestId === undefined
              ) {
                return { ...share, requestId: proposal.id };
              }
              return share;
            });
          });
          if (validProposals.length > 0) {
            draft.multisigs.pendingProposals[address] = validProposals;
          } else {
            delete draft.multisigs.pendingProposals[address];
          }
        }
      );
    }),
} as any;

export const accountsMigrations = {
  0: identity,
  1: identity,
  2: (state: any) =>
    produce(state, (draft: any) => {
      draft.items.forEach((account: any) => {
        if (account.type === "secret_key") {
          account.curve = "ed25519";
        }
      });
    }),
  3: identity,
  4: (state: any) =>
    produce(state, (draft: any) => {
      draft.items.forEach((account: any) => {
        if (account.type === "ledger" && !account.derivationPathTemplate) {
          account.derivationPathTemplate = undefined;

          if (account.derivationPath === "44'/1729'/0'/0'") {
            account.derivationPathTemplate = "44'/1729'/?'/0'";
          } else if (account.derivationPath === "44'/1729'/0'/0'/0'") {
            account.derivationPathTemplate = "44'/1729'/?'/0'/0'";
          }
        }
      });
    }),
  5: identity,
  6: identity,
  7: identity,
  8: (state: any) =>
    produce(state, (draft: any) => {
      draft.items.forEach((account: any) => {
        if (account.type === "mnemonic") {
          account.isVerified = true;
        }
      });
    }),
  9: identity,
  10: identity,
  11: identity,
  12: identity,
  13: (state: any) =>
    produce(state, (draft: any) => {
      draft.hiddenAccounts = draft.hiddenAccounts ?? [];
    }),
  14: identity,
  15: identity,
  16: (state: any) =>
    produce(state, (draft: any) => {
      delete draft.defaultAccount;
    }),
  17: identity,
  18: identity,
  // EncryptedData gained optional `kdf`/`cipher` fields; legacy blobs default
  // to PBKDF2-SHA256/SHA-512 parameters, so no transformation is needed.
  19: identity,
  20: identity,
  21: identity,
  22: identity,
  23: identity,
} as any;
