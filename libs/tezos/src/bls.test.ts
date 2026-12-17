import { InMemorySigner } from "@taquito/signer";

import { MAINNET } from "./Network";
import {
  aggregateBlsProofs,
  aggregateBlsPublicKeys,
  aggregateBlsSignatures,
  encodeBlsSignedOperation,
  generateBlsSecretKey,
  proveBlsPossession,
  signBlsMessage,
  verifyBlsOperationSignature,
} from "./bls";
import {
  mockBlsAddress,
  mockBlsProof,
  mockBlsPublicKey,
  mockBlsPublicKeyHash,
  mockBlsSecretKey,
} from "./testUtils";

const rpc = vi.hoisted(() => ({
  aggregatePublicKeys: vi.fn(),
  aggregateProofs: vi.fn(),
  aggregateSignatures: vi.fn(),
}));

vi.mock("@taquito/taquito", () => ({
  TezosToolkit: class {
    rpc = rpc;
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

const mockRandomValues = (values: (Uint8Array | undefined)[]) => {
  let call = 0;

  return vi.spyOn(globalThis.crypto, "getRandomValues").mockImplementation(<
    T extends ArrayBufferView | null,
  >(
    array: T
  ): T => {
    const bytes = values[call];
    call += 1;
    if (!bytes) {
      throw new Error("Unexpected random values request");
    }
    (array as unknown as { set: (bytes: Uint8Array) => void }).set(bytes);
    return array;
  });
};

describe("bls", () => {
  describe("aggregateBlsPublicKeys", () => {
    it("delegates aggregation to the node and parses the tz4 address", async () => {
      rpc.aggregatePublicKeys.mockResolvedValue({
        public_key: mockBlsPublicKey,
        public_key_hash: mockBlsPublicKeyHash,
      });

      await expect(
        aggregateBlsPublicKeys(
          [{ publicKey: mockBlsPublicKey, proof: mockBlsProof }],
          MAINNET
        )
      ).resolves.toEqual({
        address: mockBlsAddress(),
        publicKey: mockBlsPublicKey,
      });
      expect(rpc.aggregatePublicKeys).toHaveBeenCalledWith([
        { public_key: mockBlsPublicKey, proof: mockBlsProof },
      ]);
    });

    it("throws when the node cannot aggregate the keys", async () => {
      rpc.aggregatePublicKeys.mockResolvedValue(null);

      await expect(
        aggregateBlsPublicKeys(
          [{ publicKey: mockBlsPublicKey, proof: mockBlsProof }],
          MAINNET
        )
      ).rejects.toThrow("Could not aggregate the BLS public keys");
    });
  });

  describe("aggregateBlsProofs", () => {
    it("returns the aggregated proof", async () => {
      rpc.aggregateProofs.mockResolvedValue(mockBlsProof);

      await expect(
        aggregateBlsProofs(mockBlsPublicKey, [mockBlsProof, mockBlsProof], MAINNET)
      ).resolves.toEqual(mockBlsProof);
      expect(rpc.aggregateProofs).toHaveBeenCalledWith({
        public_key: mockBlsPublicKey,
        proofs: [mockBlsProof, mockBlsProof],
      });
    });

    it("throws when aggregation returns null", async () => {
      rpc.aggregateProofs.mockResolvedValue(null);

      await expect(
        aggregateBlsProofs(mockBlsPublicKey, [mockBlsProof], MAINNET)
      ).rejects.toThrow("Could not aggregate the BLS proofs of possession");
    });
  });

  describe("aggregateBlsSignatures", () => {
    it("returns the aggregated signature", async () => {
      rpc.aggregateSignatures.mockResolvedValue(mockBlsProof);

      await expect(
        aggregateBlsSignatures(
          mockBlsPublicKey,
          "03aabb",
          [mockBlsProof, mockBlsProof],
          MAINNET
        )
      ).resolves.toEqual(mockBlsProof);
      expect(rpc.aggregateSignatures).toHaveBeenCalledWith({
        public_key: mockBlsPublicKey,
        message: "03aabb",
        signature_shares: [mockBlsProof, mockBlsProof],
      });
    });

    it("throws when aggregation returns null", async () => {
      rpc.aggregateSignatures.mockResolvedValue(null);

      await expect(
        aggregateBlsSignatures(mockBlsPublicKey, "03aabb", [mockBlsProof], MAINNET)
      ).rejects.toThrow("Could not aggregate the BLS signatures");
    });
  });

  it("signs, verifies and encodes a BLS manager operation with Taquito", async () => {
    const message = "03aabbcc";
    const signature = await signBlsMessage(mockBlsSecretKey, message);

    expect(signature.startsWith("BLsig")).toBe(true);
    expect(verifyBlsOperationSignature(message, mockBlsPublicKey, signature)).toBe(true);
    expect(encodeBlsSignedOperation("aabbcc", signature).startsWith("aabbccff03")).toBe(true);
  });

  it("generates a proof of possession with Taquito", async () => {
    const proof = await proveBlsPossession(mockBlsSecretKey);

    expect(proof).toEqual(mockBlsProof);
  });

  describe("generateBlsSecretKey", () => {
    const BLS12_381_SCALAR_ORDER =
      0x73eda753299d7d483339d80809a1d80553bda402fffe5bfeffffffff00000001n;
    const scalarToBytes = (value: bigint) => {
      const bytes = new Uint8Array(32);
      for (let index = 31; index >= 0; index -= 1) {
        bytes[index] = Number(value & 0xffn);
        value >>= 8n;
      }
      return bytes;
    };
    const validScalar = scalarToBytes(1n);

    it("rejects out-of-range and zero candidates and encodes the scalar as BLsk", async () => {
      const spy = mockRandomValues([
        new Uint8Array(32).fill(0xff),
        new Uint8Array(32),
        validScalar,
      ]);

      const secretKey = generateBlsSecretKey();

      expect(spy).toHaveBeenCalledTimes(3);
      expect(secretKey).toBe("BLsk1WMPAhZeJzXkiXyaxiYoy72Kq4QwFN6pWPAzB7daYE8Zm22RA9");
      spy.mockRestore();

      const signer = new InMemorySigner(secretKey);
      await expect(signer.publicKey()).resolves.toBe(
        "BLpk1rPfngULBtgaEaGYT3ympFNz5cRY4gQFqEjfJVLX4Y9FC3KpdbgcdGsFSGNqUEuV7JUaFLDc"
      );
      await expect(signer.publicKeyHash()).resolves.toBe("tz4AihNkfQ47MAyv5nXTAiFsxvGqAMGFk9wX");
    });

    it("accepts the largest valid scalar (r - 1)", () => {
      const spy = mockRandomValues([scalarToBytes(BLS12_381_SCALAR_ORDER - 1n)]);

      expect(() => generateBlsSecretKey()).not.toThrow();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it("rejects the scalar order r as an invalid candidate", () => {
      const spy = mockRandomValues([scalarToBytes(BLS12_381_SCALAR_ORDER), validScalar]);

      expect(generateBlsSecretKey()).toBe(
        "BLsk1WMPAhZeJzXkiXyaxiYoy72Kq4QwFN6pWPAzB7daYE8Zm22RA9"
      );
      expect(spy).toHaveBeenCalledTimes(2);
    });
  });
});
