import { MAINNET } from "./Network";
import {
  aggregateBlsProofs,
  aggregateBlsPublicKeys,
  aggregateBlsSignatures,
  encodeBlsSignedOperation,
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
});
