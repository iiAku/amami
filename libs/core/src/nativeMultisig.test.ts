import {
  MAINNET,
  encodeBlsSignedOperation,
  mockBlsAddress,
  mockBlsAddressB,
  mockBlsProof,
  mockBlsPublicKey,
  mockBlsPublicKeyB,
  mockBlsSecretKey,
  signBlsMessage,
} from "@amami/tezos";
import { executeParams } from "../../test-utils/src/executeParams";
import { makeAccountOperations } from "./AccountOperations";
import { type NativeMultisigPendingOperation } from "./NativeMultisigTypes";
import {
  aggregateNativeMultisigSignature,
  createNativeMultisigProofRequest,
  createNativeMultisigProposal,
  estimateNativeMultisig,
  injectNativeMultisigProposal,
  parseNativeMultisigProofRequest,
  parseNativeMultisigSigningRequest,
} from "./nativeMultisig";
import {
  mockImplicitAccount,
  mockNativeMultisigAccount,
  mockTezOperation,
} from "./testUtils";

const rpc = vi.hoisted(() => ({
  getChainId: vi.fn().mockResolvedValue("NetX"),
  getConstants: vi.fn(),
  injectOperation: vi.fn(),
  aggregateSignatures: vi.fn(),
}));

const workflow = vi.hoisted(() => ({
  estimate: { batch: vi.fn() },
  prepare: { batch: vi.fn() },
  toSignable: vi.fn(),
}));

vi.mock("@taquito/taquito", () => ({
  TezosToolkit: class {
    rpc = rpc;
    prepareFor = vi.fn(() => workflow);
  },
}));

const estimateResult = {
  burnFeeMutez: 0,
  gasLimit: 169,
  storageLimit: 0,
  suggestedFeeMutez: 289,
  totalCost: 269,
};

const multisig = mockNativeMultisigAccount(0, { proof: mockBlsProof });
const nativeOperations = makeAccountOperations(multisig, undefined, [mockTezOperation(0)]);

beforeEach(() => {
  vi.clearAllMocks();
  rpc.getChainId.mockResolvedValue("NetX");
  workflow.estimate.batch.mockResolvedValue([estimateResult]);
});

describe("nativeMultisig", () => {
  describe("estimateNativeMultisig", () => {
    it("uses the detached workflow and returns estimates", async () => {
      const estimated = await estimateNativeMultisig(nativeOperations as any, MAINNET);

      expect(workflow.estimate.batch).toHaveBeenCalled();
      expect(estimated).toEqual({
        ...nativeOperations,
        network: MAINNET,
        chainId: "NetX",
        estimates: [executeParams({ fee: 289, gasLimit: 169 })],
      });
    });

    it("extracts the automatic reveal estimate", async () => {
      const revealEstimate = {
        ...estimateResult,
        gasLimit: 2,
        storageLimit: 5,
        suggestedFeeMutez: 6,
        totalCost: 7,
      };
      workflow.estimate.batch.mockResolvedValueOnce([revealEstimate, estimateResult]);

      const estimated = await estimateNativeMultisig(nativeOperations as any, MAINNET);

      expect(estimated.revealEstimate).toEqual(
        executeParams({ fee: 7, gasLimit: 2, storageLimit: 5 })
      );
      expect(estimated.estimates).toEqual([
        executeParams({ fee: 289, gasLimit: 169 }),
      ]);
    });
  });

  describe("createNativeMultisigProposal", () => {
    it("stores a signable local request", async () => {
      workflow.prepare.batch.mockResolvedValue({
        opOb: { branch: "BLockBranch", protocol: "Proto", contents: [] },
        counter: 5,
      });
      workflow.toSignable.mockResolvedValue({
        unsignedBytes: "aabbcc",
        watermarkedBytes: "03aabbcc",
      });
      rpc.getConstants.mockResolvedValue({
        max_operations_time_to_live: 100,
        minimal_block_delay: 10,
      });

      const estimated = {
        ...nativeOperations,
        estimates: [executeParams({ fee: 123, gasLimit: 456, storageLimit: 7 })],
        network: MAINNET,
        chainId: "NetX",
      };
      const proposal = await createNativeMultisigProposal(estimated as any, MAINNET);

      expect(workflow.prepare.batch).toHaveBeenCalledWith([
        expect.objectContaining({
          kind: "transaction",
          fee: 123,
          gasLimit: 456,
          storageLimit: 7,
        }),
      ]);
      expect(proposal).toEqual(
        expect.objectContaining({
          multisigAddress: multisig.address.pkh,
          networkName: MAINNET.name,
          unsignedBytes: "aabbcc",
          watermarkedBytes: "03aabbcc",
          branch: "BLockBranch",
          counter: 5,
          protocol: "Proto",
          signatureShares: [],
          estimates: estimated.estimates,
        })
      );
      expect(proposal.id).toMatch(/^[0-9a-f]{12}$/);
      expect(proposal.expiresAt).toBeGreaterThan(proposal.createdAt);
    });

    it("rejects non native multisig operations", async () => {
      const implicitOperations = makeAccountOperations(
        mockImplicitAccount(0),
        mockImplicitAccount(0),
        [mockTezOperation(0)]
      );

      await expect(
        createNativeMultisigProposal(
          { ...implicitOperations, estimates: [executeParams()] } as any,
          MAINNET
        )
      ).rejects.toThrow("Only native multisig operations can create a signing request");
    });
  });

  it("aggregates signature shares through the node", async () => {
    rpc.aggregateSignatures.mockResolvedValue(mockBlsProof);
    const proposal = {
      watermarkedBytes: "03aabbcc",
      signatureShares: [
        { participant: mockBlsAddress().pkh, signature: mockBlsProof },
      ],
    } as NativeMultisigPendingOperation;

    await expect(
      aggregateNativeMultisigSignature(
        { ...multisig, publicKey: mockBlsPublicKey },
        proposal,
        MAINNET
      )
    ).resolves.toEqual(mockBlsProof);
    expect(rpc.aggregateSignatures).toHaveBeenCalledWith({
      public_key: mockBlsPublicKey,
      message: "03aabbcc",
      signature_shares: [mockBlsProof],
    });
  });

  describe("native multisig proof requests", () => {
    const request = createNativeMultisigProofRequest(multisig, MAINNET.name);

    it("creates and parses a proof request", () => {
      expect(request).toEqual({
        type: "native-multisig-proof-request",
        version: 1,
        multisigAddress: multisig.address.pkh,
        multisigPublicKey: multisig.publicKey,
        networkName: MAINNET.name,
        participants: [mockBlsAddress().pkh, mockBlsAddressB().pkh],
      });
      expect(parseNativeMultisigProofRequest(JSON.stringify(request))).toEqual(request);
    });

    it.each([
      ["invalid JSON", "not json", "Paste a valid reveal proof request JSON"],
      ["unsupported type", JSON.stringify({ ...request, type: "other" }), "Unsupported reveal proof request"],
      [
        "invalid multisig address",
        JSON.stringify({ ...request, multisigAddress: "invalid" }),
        "The reveal proof request has an invalid multisig address",
      ],
      [
        "mismatched multisig public key",
        JSON.stringify({ ...request, multisigPublicKey: mockBlsPublicKeyB }),
        "The reveal proof request public key does not match the multisig address",
      ],
      [
        "invalid participants",
        JSON.stringify({ ...request, participants: [mockBlsAddress().pkh] }),
        "The reveal proof request has invalid participants",
      ],
      [
        "duplicate participants",
        JSON.stringify({
          ...request,
          participants: [mockBlsAddress().pkh, mockBlsAddress().pkh],
        }),
        "The reveal proof request has duplicate participants",
      ],
    ])("rejects %s", (_, raw, message) => {
      expect(() => parseNativeMultisigProofRequest(raw)).toThrow(message);
    });
  });

  describe("native multisig signing requests", () => {
    const request = {
      type: "native-multisig-request",
      version: 1,
      id: "request-1",
      multisigAddress: multisig.address.pkh,
      multisigPublicKey: multisig.publicKey,
      networkName: MAINNET.name,
      participants: [mockBlsAddress().pkh, mockBlsAddressB().pkh],
      watermarkedBytes: "03aabbcc",
    };

    it("parses the signing data and ignores extra fields", () => {
      expect(
        parseNativeMultisigSigningRequest(
          JSON.stringify({ ...request, operations: [], estimates: [] })
        )
      ).toEqual(request);
    });

    it.each([
      ["invalid JSON", "not json", "Paste a valid signing request JSON"],
      [
        "unsupported type",
        JSON.stringify({ ...request, type: "other" }),
        "Unsupported signing request",
      ],
      [
        "invalid ID",
        JSON.stringify({ ...request, id: "" }),
        "The signing request has an invalid ID",
      ],
      [
        "invalid bytes",
        JSON.stringify({ ...request, watermarkedBytes: "zz" }),
        "The signing request has invalid bytes",
      ],
      [
        "mismatched public key",
        JSON.stringify({ ...request, multisigPublicKey: mockBlsPublicKeyB }),
        "The signing request public key does not match the multisig address",
      ],
    ])("rejects %s", (_, raw, message) => {
      expect(() => parseNativeMultisigSigningRequest(raw)).toThrow(message);
    });
  });

  describe("injectNativeMultisigProposal", () => {
    it("validates and injects the signed operation", async () => {
      const watermarkedBytes = "03aabbcc";
      const signature = await signBlsMessage(mockBlsSecretKey, watermarkedBytes);
      rpc.injectOperation.mockResolvedValue("ooHash");
      const proposal = {
        unsignedBytes: "aabbcc",
        watermarkedBytes,
      } as NativeMultisigPendingOperation;
      const account = {
        ...multisig,
        address: mockBlsAddress(),
        publicKey: mockBlsPublicKey,
      };

      await expect(
        injectNativeMultisigProposal(account, proposal, signature, MAINNET)
      ).resolves.toEqual("ooHash");
      expect(rpc.injectOperation).toHaveBeenCalledWith(
        encodeBlsSignedOperation("aabbcc", signature)
      );
    });

    it("rejects an invalid aggregated signature", async () => {
      await expect(
        injectNativeMultisigProposal(
          multisig,
          {
            unsignedBytes: "aabbcc",
            watermarkedBytes: "03aabbcc",
          } as NativeMultisigPendingOperation,
          mockBlsProof,
          MAINNET
        )
      ).rejects.toThrow("The aggregated signature is not valid for this multisig account");
      expect(rpc.injectOperation).not.toHaveBeenCalled();
    });
  });
});
