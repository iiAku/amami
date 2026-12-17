import { mockMnemonicAccount } from "@amami/core";
import { type EncryptedData, decrypt } from "@amami/crypto";
import {
  decryptSecretKey,
  mockBlsAddress,
  mockBlsEncryptedSecretKey,
  mockBlsEncryptedSecretKeyPassword,
  mockBlsProof,
  mockBlsPublicKey,
  mockBlsSecretKey,
} from "@amami/tezos";

import {
  getCurve,
  isBlsSecretKey,
  prepareBlsAccount,
  restoreFromSecretKey,
  savePreparedSecretKeyAccount,
} from "./secretKeyAccount";
import { type AmamiStore, makeStore } from "../store";
import { addTestAccount } from "../testUtils";

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

describe("secretKeyAccount", () => {
  describe.each([
    {
      curve: "ed25519" as const,
      secretKey: "edsk3QoqBuvdamxouPhin7swCvkQNgq4jP5KZPbwWNnwdZpSpJiEbq",
      publicKey: "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn",
      pkh: "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb",
    },
    {
      curve: "secp256k1" as const,
      secretKey: "spsk2jm29sHC99HDi64VBpSwEMZRQ7WfHdvQPVMZCkyWyR4spBrtRW",
      publicKey: "sppk7cFUHS8Awn5EMtC2ymhbuAXfY26397kErEmnjGcbD7mZZm1Cae7",
      pkh: "tz2XP1sHKe9YjpfQTt7oWcMgyxN8RkMURnHE",
    },
    {
      curve: "p256" as const,
      secretKey: "p2sk475pFLkLHURkbxYJN8tmJ52XDd27Cc5Rhj5Ujy9sEnLVEYH3zZ",
      publicKey: "p2pk66yNek9wyZaZeVZGcJsW3USvBj5c8n3exxD4kFPLV3PbCBEB29a",
      pkh: "tz3VqWhp2bQczQEYyfYnzj4XBRPqbreuqb3W",
    },
  ])("restore $curve key", ({ secretKey, curve, publicKey, pkh }) => {
    it("adds account and secret key to accounts slice", async () => {
      const label = "Test Account";
      const password = "12345678";

      await store.dispatch(
        restoreFromSecretKey({
          secretKey,
          label,
          password,
        })
      );

      expect(store.getState().accounts.items).toEqual([
        {
          type: "secret_key",
          address: { pkh, type: "implicit" },
          label: "Test Account",
          curve,
          pk: publicKey,
        },
      ]);

      const encrypted = store.getState().accounts.secretKeys[pkh] as EncryptedData;
      const decrypted = await decrypt(encrypted, password);
      expect(decrypted).toEqual(secretKey);
    });

    it("doesn't update accounts slice on adding account with existing pkh", async () => {
      const existingMnemonic = mockMnemonicAccount(0, {
        curve,
        pk: publicKey,
        address: { type: "implicit" as const, pkh },
      });

      addTestAccount(store, existingMnemonic);

      const label = "Secret Key Acc";
      const password = "12345678";

      await expect(() =>
        store.dispatch(
          restoreFromSecretKey({
            secretKey,
            label,
            password,
          })
        )
      ).rejects.toThrow(`Can't add account with address ${pkh} because it already exists.`);

      expect(store.getState().accounts.items).toEqual([existingMnemonic]);
      expect(store.getState().accounts.secretKeys).toEqual({});
    });
  });

  describe("restore bls key", () => {
    const label = "BLS Account";
    const password = "12345678";

    it("adds the BLS account with its proof of possession", async () => {
      await store.dispatch(
        restoreFromSecretKey({
          secretKey: mockBlsSecretKey,
          label,
          password,
        })
      );

      expect(store.getState().accounts.items).toEqual([
        {
          type: "secret_key",
          address: mockBlsAddress(),
          label,
          curve: "bls",
          pk: mockBlsPublicKey,
          proof: mockBlsProof,
        },
      ]);

      const encrypted = store.getState().accounts.secretKeys[mockBlsAddress().pkh] as EncryptedData;
      expect(await decrypt(encrypted, password)).toEqual(mockBlsSecretKey);
    });

    it("imports a real BLesk key after decrypting it", async () => {
      const secretKey = await decryptSecretKey(
        mockBlsEncryptedSecretKey,
        mockBlsEncryptedSecretKeyPassword
      );

      await store.dispatch(restoreFromSecretKey({ secretKey, label, password }));

      expect(store.getState().accounts.items).toEqual([
        {
          type: "secret_key",
          address: mockBlsAddress(),
          label,
          curve: "bls",
          pk: mockBlsPublicKey,
          proof: mockBlsProof,
        },
      ]);
    });
  });

  describe("prepareBlsAccount / savePreparedSecretKeyAccount", () => {
    it("prepares an encrypted tz4 account without persisting it until save", async () => {
      const label = "tz4 Address";
      const password = "12345678";

      const prepared = await prepareBlsAccount({ label, password });

      expect(prepared.secretKey.startsWith("BLsk")).toBe(true);
      expect(prepared.account).toMatchObject({
        type: "secret_key",
        label,
        curve: "bls",
      });
      expect(prepared.account.pk.startsWith("BLpk")).toBe(true);
      expect(prepared.account.address.pkh.startsWith("tz4")).toBe(true);
      expect(prepared.account.proof?.startsWith("BLsig")).toBe(true);
      expect(await decrypt(prepared.encryptedSecretKey, password)).toBe(prepared.secretKey);

      expect(store.getState().accounts.items).toEqual([]);
      expect(store.getState().accounts.secretKeys).toEqual({});

      await store.dispatch(savePreparedSecretKeyAccount(prepared));

      expect(store.getState().accounts.items).toEqual([prepared.account]);
      const encrypted = store.getState().accounts.secretKeys[
        prepared.account.address.pkh
      ] as EncryptedData;
      expect(await decrypt(encrypted, password)).toBe(prepared.secretKey);
    });
  });

  describe("isBlsSecretKey", () => {
    it("matches unencrypted and encrypted BLS prefixes only", () => {
      expect(isBlsSecretKey(mockBlsSecretKey)).toBe(true);
      expect(isBlsSecretKey("BLesk123")).toBe(true);
      expect(isBlsSecretKey("edsk123")).toBe(false);
      expect(isBlsSecretKey("spsk123")).toBe(false);
      expect(isBlsSecretKey("p2sk123")).toBe(false);
    });
  });

  describe("getCurve", () => {
    it("returns ed25519 for edsk", () => {
      expect(
        getCurve(
          "edskRk1hRPhBCsGRDfqRBKDY5ecPKLfBhQDC4MvmWwa8i8dXUiGEyWJ7vUDjFo1k59PHfRrQKSEM9ieJNH3FbqrrDFg18ZZorh"
        )
      ).toEqual("ed25519");
      expect(
        getCurve(
          "edesk1GXwWmGjXiLHBKxGBxwmNvG21vKBh6FBxc4CyJ8adQQE2avP5vBB57ZUZ93Anm7i4k8RmsHaPzVAvpnHkFF"
        )
      ).toEqual("ed25519");
    });

    it("returns secp256k1 for spsk", () => {
      expect(getCurve("spsk24EJohZHJkZnWEzj3w9wE7BFARpFmq5WAo9oTtqjdJ2t4pyoB3")).toEqual(
        "secp256k1"
      );
      expect(
        getCurve(
          "spesk1ZJjoYUkfR2HDYgFEDRyhSkCCdPjv5P33sV1mxmPCqXZ7kTCsSuUPkgEGBBLuMGP4YoLHqBqnLj775vREpi"
        )
      ).toEqual("secp256k1");
    });

    it("returns p256 for p2sk", () => {
      expect(getCurve("p2sk2QJEAksohs8eCZJNGiptfSDuSC9LofkLPfABLfJFJyNTLDWXfs")).toEqual("p256");
      expect(
        getCurve(
          "p2esk2TFqgNcoT4u99ut5doGTUFNwo9x4nNvkpM6YMLqXrt4SbFdQnqLM3hoAXLMB2uZYazj6LZGvcoYzk16H6Et"
        )
      ).toEqual("p256");
    });

    it("returns bls for BLsk and BLesk", () => {
      expect(getCurve(mockBlsSecretKey)).toEqual("bls");
      expect(getCurve("BLesk123")).toEqual("bls");
    });

    it("throws if secret key is invalid", () => {
      expect(() => getCurve("invalid")).toThrow("Invalid secret key");
    });
  });
});
