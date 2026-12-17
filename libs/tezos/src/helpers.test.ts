import { mnemonic1 } from "@amami/test-utils";
import TransportWebUSB from "@ledgerhq/hw-transport-webusb";
import { DerivationType, LedgerSigner } from "@taquito/ledger-signer";
import { InMemorySigner } from "@taquito/signer";

import { defaultDerivationPathTemplate, getDefaultDerivationPath } from "./derivationPathUtils";
import { isAccountRevealed } from "./fetch";
import {
  SIGNER_MISMATCH_ERROR,
  assertPkhMatches,
  assertPkhMatchesCurve,
  assertPublicKeyMatchesPkh,
  assertSignerPkh,
  curveToDerivationType,
  decryptSecretKey,
  derivePublicKeyPair,
  deriveSecretKey,
  generateHash,
  getIPFSurl,
  getLedgerPublicKeyPair,
  getPublicKeyPairFromSk,
  isValidMichelson,
  makeSigner,
} from "./helpers";
import { type FakeSigner } from "./fakeSigner";
import { MAINNET } from "./Network";
import {
  mockBlsAddress,
  mockBlsEncryptedSecretKey,
  mockBlsEncryptedSecretKeyPassword,
  mockBlsProof,
  mockBlsPublicKey,
  mockBlsPublicKeyHash,
  mockBlsSecretKey,
  mockImplicitAddress,
} from "./testUtils";

const secretKey = "edsk3QoqBuvdamxouPhin7swCvkQNgq4jP5KZPbwWNnwdZpSpJiEbq";

describe("helpers", () => {
  describe("signer pkh verification", () => {
    it("accepts a matching pkh", () => {
      expect(() => assertPkhMatches("tz1abc", "tz1abc")).not.toThrow();
    });

    it("rejects a different pkh", () => {
      expect(() => assertPkhMatches("tz1abc", "tz1def")).toThrow(SIGNER_MISMATCH_ERROR);
    });

    it("checks the signer's publicKeyHash", async () => {
      const signer = { publicKeyHash: vi.fn().mockResolvedValue("tz1abc") };

      await expect(assertSignerPkh(signer, "tz1abc")).resolves.toBeUndefined();
      await expect(assertSignerPkh(signer, "tz1def")).rejects.toThrow(
        SIGNER_MISMATCH_ERROR
      );
    });
  });

  it("getPublicKeyPairFromSk", async () => {
    const { pkh, pk } = await getPublicKeyPairFromSk(secretKey);

    expect(pkh).toEqual("tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb");
    expect(pk).toEqual("edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn");
  });

  it("supports BLS secret keys imported from Octez", async () => {
    expect(await getPublicKeyPairFromSk(mockBlsSecretKey)).toEqual({
      pk: mockBlsPublicKey,
      pkh: mockBlsPublicKeyHash,
    });
  });

  describe("isAccountRevealed", () => {
    it("returns true for a revealed account", async () => {
      const mockResponse = {
        type: "user",
        revealed: true,
      };
      vi.spyOn(global, "fetch").mockResolvedValue({
        json: () => Promise.resolve(mockResponse),
      } as Response);
      const result = await isAccountRevealed(mockImplicitAddress(0).pkh, MAINNET);
      expect(fetch).toHaveBeenCalledWith(
        `${MAINNET.tzktApiUrl}/v1/accounts/${mockImplicitAddress(0).pkh}?select.fields=type,revealed`
      );
      expect(result).toEqual(true);
    });

    it("returns false for unrevealed account", async () => {
      const mockResponse = {
        type: "user",
        revealed: false,
      };
      vi.spyOn(global, "fetch").mockResolvedValue({
        json: () => Promise.resolve(mockResponse),
      } as Response);
      const result = await isAccountRevealed(mockImplicitAddress(0).pkh, MAINNET);
      expect(fetch).toHaveBeenCalledWith(
        `${MAINNET.tzktApiUrl}/v1/accounts/${mockImplicitAddress(0).pkh}?select.fields=type,revealed`
      );
      expect(result).toEqual(false);
    });

    it("returns false for empty response", async () => {
      const mockResponse = { type: "empty" };
      vi.spyOn(global, "fetch").mockResolvedValue({
        json: () => Promise.resolve(mockResponse),
      } as Response);
      const result = await isAccountRevealed(mockImplicitAddress(0).pkh, MAINNET);
      expect(fetch).toHaveBeenCalledWith(
        `${MAINNET.tzktApiUrl}/v1/accounts/${mockImplicitAddress(0).pkh}?select.fields=type,revealed`
      );
      expect(result).toEqual(false);
    });
  });

  describe("isValidMichelson", () => {
    it("returns true for valid expressions", () => {
      expect(isValidMichelson({ prim: "pair" })).toEqual(true);
      expect(isValidMichelson({ prim: "storage", args: [] })).toEqual(true);
    });

    it("returns false for invalid expressions", () => {
      expect(isValidMichelson({})).toEqual(false);
      expect(isValidMichelson({ prim: "lambda", args: {} })).toEqual(false);
    });
  });

  test("generateHash", () => {
    vi.setSystemTime(new Date("2022-12-27T14:15:49.760Z"));

    const first = generateHash();
    const second = generateHash();

    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(second).toMatch(/^[0-9a-f]{64}$/);
    expect(first).not.toEqual(second);
  });

  describe("curveToDerivationPath", () => {
    it.each([
      { curve: "ed25519" as const, type: DerivationType.ED25519 },
      { curve: "secp256k1" as const, type: DerivationType.SECP256K1 },
      { curve: "p256" as const, type: DerivationType.P256 },
    ])("returns the correct derivation path for %s", ({ curve, type }) => {
      expect(curveToDerivationType(curve)).toEqual(type);
    });

    it("throws an error for unsupported curves", () => {
      expect(() => curveToDerivationType("bip25519")).toThrow("bip25519 is not supported in Tezos");
    });
  });

  describe("makeSigner", () => {
    it.each(["mnemonic" as const, "secret_key" as const])(
      "returns an InMemorySigner for %s config",
      async type => {
        expect(await makeSigner({ type, network: MAINNET, secretKey })).toBeInstanceOf(
          InMemorySigner
        );
      }
    );

    it("returns a FakeSigner for fake config", async () => {
      const signer = await makeSigner({
        type: "fake",
        network: MAINNET,
        signer: { pk: "pk", address: mockImplicitAddress(0) },
      });

      await expect(signer.publicKey()).resolves.toEqual("pk");
      await expect(signer.publicKeyHash()).resolves.toEqual(mockImplicitAddress(0).pkh);
    });

    it("returns the stored proof from a FakeSigner", async () => {
      const signer = await makeSigner({
        type: "fake",
        network: MAINNET,
        signer: { pk: mockBlsPublicKey, address: mockBlsAddress(), proof: mockBlsProof },
      });

      const fakeSigner = signer as FakeSigner;
      await expect(fakeSigner.provePossession()).resolves.toEqual({
        prefixSig: mockBlsProof,
        sig: mockBlsProof,
        rawSignature: new Uint8Array(),
      });
    });

    it("returns a LedgerSigner for ledger config", async () => {
      vi.spyOn(TransportWebUSB, "list").mockResolvedValue([]);
      vi.spyOn(TransportWebUSB, "create").mockResolvedValue({ setScrambleKey: vi.fn() } as any);

      const signer = await makeSigner({
        type: "ledger",
        network: MAINNET,
        account: { derivationPath: defaultDerivationPathTemplate, curve: "ed25519" },
      });

      expect(signer).toBeInstanceOf(LedgerSigner);
    });
  });

  test("deriveSecretKey", async () => {
    expect(await deriveSecretKey(mnemonic1, getDefaultDerivationPath(0), "ed25519")).toEqual(
      "edskRicpWcBughiZrP7jDEXse7gMSwa1HG6CEEHZa9y6eBYfpoAii3BqFdemgfpehhbGjxgkPpECxqcCQReGNLsAsh46TwGDEA"
    );
  });

  test("derivePublicKeyPair", async () => {
    expect(await derivePublicKeyPair(mnemonic1, getDefaultDerivationPath(0), "ed25519")).toEqual({
      pk: "edpkuwYWCugiYG7nMnVUdopFmyc3sbMSiLqsJHTQgGtVhtSdLSw6HG",
      pkh: "tz1UNer1ijeE9ndjzSszRduR3CzX49hoBUB3",
    });

    expect(await derivePublicKeyPair(mnemonic1, getDefaultDerivationPath(0), "secp256k1")).toEqual({
      pk: "sppk7aVaRDWwyLRP3iL79sNavXktYCK8x3i7ywhZC9LAFiqyb4DvJNA",
      pkh: "tz2V1jhdHEHk1WdJyFjEqRKd1HSDXDHRs8RH",
    });

    expect(await derivePublicKeyPair(mnemonic1, getDefaultDerivationPath(0), "p256")).toEqual({
      pk: "p2pk66NyfBBw8CNy6CqRKBnwMUz5XeTw4vGfPcQXNWFLvFkQcaLs6gj",
      pkh: "tz3e2DhEg6Hyvo8a68kj3RcQw4C9ywYaYC5P",
    });
  });

  test.each(["ed25519", "secp256k1", "p256"] as const)(
    "signs with a derived %s secret key",
    async curve => {
      const derivationPath = getDefaultDerivationPath(0);
      const secretKey = await deriveSecretKey(mnemonic1, derivationPath, curve);
      const { pkh } = await derivePublicKeyPair(mnemonic1, derivationPath, curve);
      const signer = await makeSigner({ type: "secret_key", network: MAINNET, secretKey });

      expect(await signer.publicKeyHash()).toEqual(pkh);
      await expect(signer.sign("deadbeef")).resolves.toEqual(
        expect.objectContaining({ prefixSig: expect.any(String) })
      );
    }
  );

  describe("Ledger key validation", () => {
    it.each(["ed25519", "secp256k1", "p256"] as const)(
      "accepts a matching %s key pair",
      async curve => {
        const { pk, pkh } = await derivePublicKeyPair(
          mnemonic1,
          getDefaultDerivationPath(0),
          curve
        );

        expect(() => assertPkhMatchesCurve(pkh, curve)).not.toThrow();
        expect(() => assertPublicKeyMatchesPkh(pk, pkh)).not.toThrow();
      }
    );

    it("rejects an address from another curve", async () => {
      const { pkh } = await derivePublicKeyPair(
        mnemonic1,
        getDefaultDerivationPath(0),
        "ed25519"
      );

      expect(() => assertPkhMatchesCurve(pkh, "secp256k1")).toThrow(
        "The account address does not match the secp256k1 curve."
      );
    });

    it("rejects a public key that does not match the address", async () => {
      const { pk } = await derivePublicKeyPair(
        mnemonic1,
        getDefaultDerivationPath(0),
        "ed25519"
      );
      const { pkh } = await derivePublicKeyPair(
        mnemonic1,
        getDefaultDerivationPath(1),
        "ed25519"
      );

      expect(() => assertPublicKeyMatchesPkh(pk, pkh)).toThrow(
        "The public key does not match the account address."
      );
    });

    it("rejects an invalid public key", () => {
      expect(() => assertPublicKeyMatchesPkh("not-a-public-key", "tz1abc")).toThrow(
        "Invalid public key returned by the Ledger device."
      );
    });

    it("closes the transport when Ledger public key retrieval fails", async () => {
      const transport = {
        close: vi.fn(),
        send: vi.fn().mockRejectedValue(new Error("ledger failed")),
        setScrambleKey: vi.fn(),
      };
      const createSpy = vi
        .spyOn(TransportWebUSB, "create")
        .mockResolvedValue(transport as never);

      await expect(
        getLedgerPublicKeyPair("44'/1729'/0'/0'", "secp256k1")
      ).rejects.toThrow();

      expect(transport.close).toHaveBeenCalledTimes(1);
      createSpy.mockRestore();
    });
  });

  describe("getIPFSurl", () => {
    it("returns nothing if no URI is provided", () => {
      expect(getIPFSurl(undefined)).toBe(undefined);
    });

    it("converts an IPFS URI to an HTTP one", () => {
      expect(getIPFSurl("ipfs://some/image/uri")).toBe(
        "https://ipfs.fileship.xyz/some/image/uri"
      );
    });
  });

  describe("decryptSecretKey", () => {
    const ENCRYPTED_SECRET_KEY =
      "edesk1GXwWmGjXiLHBKxGBxwmNvG21vKBh6FBxc4CyJ8adQQE2avP5vBB57ZUZ93Anm7i4k8RmsHaPzVAvpnHkFF";
    const UNENCRYPTED_SECRET_KEY =
      "edskRk1hRPhBCsGRDfqRBKDY5ecPKLfBhQDC4MvmWwa8i8dXUiGEyWJ7vUDjFo1k59PHfRrQKSEM9ieJNH3FbqrrDFg18ZZorh";

    it("returns the same key if it's not encrypted", async () => {
      await expect(decryptSecretKey(UNENCRYPTED_SECRET_KEY, "")).resolves.toEqual(
        UNENCRYPTED_SECRET_KEY
      );
    });

    it("returns the same key if it's not encrypted when arbitrary password is provided", async () => {
      await expect(decryptSecretKey(UNENCRYPTED_SECRET_KEY, "test pass")).resolves.toEqual(
        UNENCRYPTED_SECRET_KEY
      );
    });

    it("decrypts the key if it's encrypted", async () => {
      await expect(decryptSecretKey(ENCRYPTED_SECRET_KEY, "test")).resolves.toEqual(
        UNENCRYPTED_SECRET_KEY
      );
    });

    it("throws an error if the password is incorrect", async () => {
      await expect(decryptSecretKey(ENCRYPTED_SECRET_KEY, "wrong password")).rejects.toThrow(
        "Key-password pair is invalid"
      );
    });

    it("decrypts an encrypted BLS secret key", async () => {
      await expect(
        decryptSecretKey(
          mockBlsEncryptedSecretKey,
          mockBlsEncryptedSecretKeyPassword
        )
      ).resolves.toEqual(mockBlsSecretKey);
    });

    it("returns an unencrypted BLS secret key unchanged", async () => {
      await expect(decryptSecretKey(mockBlsSecretKey, "")).resolves.toEqual(
        mockBlsSecretKey
      );
    });

    it("rejects an encrypted BLS secret key with the wrong password", async () => {
      await expect(
        decryptSecretKey(mockBlsEncryptedSecretKey, "wrong password")
      ).rejects.toThrow("Key-password pair is invalid");
    });

    it("throws when the key is invalid", async () => {
      await expect(decryptSecretKey(UNENCRYPTED_SECRET_KEY + "asdasd", "")).rejects.toThrow(
        "Invalid secret key: checksum doesn't match"
      );
    });
  });
});
