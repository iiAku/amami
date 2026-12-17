import {
  MAINNET,
  encodeBlsSignedOperation,
  mockBlsAddress,
  mockBlsAddressB,
  mockBlsAddressC,
  mockBlsProof,
  mockBlsProofB,
  mockBlsProofC,
  mockBlsPublicKey,
  mockBlsPublicKeyB,
  mockBlsPublicKeyC,
  mockBlsSecretKey,
  signBlsMessage,
} from "@amami/tezos";
import { LocalForger } from "@taquito/local-forging";
import { OpKind, type OperationContents } from "@taquito/rpc";

import { executeParams } from "../../test-utils/src/executeParams";
import { makeAccountOperations } from "./AccountOperations";
import {
  type NativeMultisigPendingOperation,
  type NativeMultisigSigningRequest,
} from "./NativeMultisigTypes";
import {
  aggregateNativeMultisigProof,
  aggregateNativeMultisigSignature,
  createNativeMultisigProofRequest,
  createNativeMultisigProposal,
  decodeNativeMultisigSigningRequest,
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
  aggregateProofs: vi.fn(),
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

const threeParticipantSigners = [
  { ...mockBlsAddress(), publicKey: mockBlsPublicKey, proof: mockBlsProof },
  { ...mockBlsAddressB(), publicKey: mockBlsPublicKeyB, proof: mockBlsProofB },
  { ...mockBlsAddressC(), publicKey: mockBlsPublicKeyC, proof: mockBlsProofC },
];
const threeParticipantMultisig = mockNativeMultisigAccount(0, {
  proof: mockBlsProof,
  threshold: 3,
  signers: threeParticipantSigners,
});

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

  it("aggregates three signature shares for a three-participant multisig", async () => {
    const signatures = [mockBlsProof, mockBlsProofB, mockBlsProofC];
    rpc.aggregateSignatures.mockResolvedValue(signatures[0]);
    const proposal = {
      watermarkedBytes: "03aabbcc",
      signatureShares: threeParticipantSigners.map((signer, index) => ({
        participant: signer.pkh,
        signature: signatures[index],
      })),
    } as NativeMultisigPendingOperation;

    await expect(
      aggregateNativeMultisigSignature(threeParticipantMultisig, proposal, MAINNET)
    ).resolves.toEqual(signatures[0]);
    expect(rpc.aggregateSignatures).toHaveBeenCalledWith({
      public_key: mockBlsPublicKey,
      message: "03aabbcc",
      signature_shares: signatures,
    });
  });

  it("aggregates three proof fragments through the node", async () => {
    const proofs = [mockBlsProof, mockBlsProofB, mockBlsProofC];
    rpc.aggregateProofs.mockResolvedValue(proofs[0]);

    await expect(
      aggregateNativeMultisigProof(threeParticipantMultisig, proofs, MAINNET)
    ).resolves.toEqual(proofs[0]);
    expect(rpc.aggregateProofs).toHaveBeenCalledWith({
      public_key: mockBlsPublicKey,
      proofs,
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

    it("round-trips the optional chain ID", () => {
      const chainedRequest = createNativeMultisigProofRequest(multisig, MAINNET.name, "NetX");
      expect(chainedRequest).toEqual({ ...request, chainId: "NetX" });
      expect(parseNativeMultisigProofRequest(JSON.stringify(chainedRequest))).toEqual(
        chainedRequest
      );
    });

    it("supports three participants", () => {
      const threeParticipantRequest = createNativeMultisigProofRequest(
        threeParticipantMultisig,
        MAINNET.name,
        "NetX"
      );

      expect(threeParticipantRequest.participants).toEqual(
        threeParticipantSigners.map(signer => signer.pkh)
      );
      expect(
        parseNativeMultisigProofRequest(JSON.stringify(threeParticipantRequest))
      ).toEqual(threeParticipantRequest);
    });

    it.each([
      ["invalid JSON", "not json", "Paste a valid reveal proof request JSON"],
      ["unsupported type", JSON.stringify({ ...request, type: "other" }), "Unsupported reveal proof request"],
      [
        "invalid chain ID",
        JSON.stringify({ ...request, chainId: " " }),
        "The reveal proof request has an invalid chain ID",
      ],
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
      chainId: "NetX",
      participants: [mockBlsAddress().pkh, mockBlsAddressB().pkh],
      unsignedBytes: "aabbcc",
      watermarkedBytes: "03aabbcc",
      expiresAt: 1893456000000,
    };

    it("parses the signing data and ignores extra fields", () => {
      expect(
        parseNativeMultisigSigningRequest(
          JSON.stringify({ ...request, operations: [], estimates: [] })
        )
      ).toEqual(request);
    });

    it("accepts three participants", () => {
      const threeParticipantRequest = {
        ...request,
        participants: threeParticipantSigners.map(signer => signer.pkh),
      };

      expect(
        parseNativeMultisigSigningRequest(JSON.stringify(threeParticipantRequest))
      ).toEqual(threeParticipantRequest);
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
        "invalid unsigned bytes",
        JSON.stringify({ ...request, unsignedBytes: "zz" }),
        "The signing request has invalid unsigned bytes",
      ],
      [
        "mismatched watermarked bytes",
        JSON.stringify({ ...request, watermarkedBytes: "03aabbcd" }),
        "The signing request watermarked bytes do not match its unsigned bytes",
      ],
      [
        "invalid chain ID",
        JSON.stringify({ ...request, chainId: "" }),
        "The signing request has an invalid chain ID",
      ],
      [
        "invalid expiry",
        JSON.stringify({ ...request, expiresAt: -1 }),
        "The signing request has an invalid expiry",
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

  describe("decodeNativeMultisigSigningRequest", () => {
    const branch = "BLr3xAWdfd7BEnhUXU7vzcTBMy52upMWLiLDvwd8VdHyzKnmho4";
    const request: Omit<
      NativeMultisigSigningRequest,
      "unsignedBytes" | "watermarkedBytes"
    > = {
      type: "native-multisig-request",
      version: 1,
      id: "request-1",
      multisigAddress: multisig.address.pkh,
      multisigPublicKey: multisig.publicKey,
      networkName: MAINNET.name,
      participants: [mockBlsAddress().pkh, mockBlsAddressB().pkh],
    };
    const transaction: OperationContents = {
      kind: OpKind.TRANSACTION,
      source: multisig.address.pkh,
      fee: "1420",
      counter: "1",
      gas_limit: "1000",
      storage_limit: "0",
      amount: "10000",
      destination: mockBlsAddressB().pkh,
    };
    const forge = (contents: OperationContents[]) =>
      new LocalForger().forge({ branch, contents });
    const withBytes = (unsignedBytes: string) => ({
      ...request,
      unsignedBytes,
      watermarkedBytes: `03${unsignedBytes}`,
    });

    it("decodes and validates the real operation bytes", async () => {
      const unsignedBytes = await forge([transaction]);
      const decoded = await decodeNativeMultisigSigningRequest(
        withBytes(unsignedBytes)
      );

      expect(decoded).toEqual({
        ...withBytes(unsignedBytes),
        branch,
        contents: [transaction],
        totalFee: 1420,
      });
    });

    it("rejects malformed operation bytes", async () => {
      await expect(
        decodeNativeMultisigSigningRequest(withBytes("00"))
      ).rejects.toThrow("The signing request contains invalid operation bytes");
    });

    it("rejects operations from another account", async () => {
      const unsignedBytes = await forge([
        { ...transaction, source: mockBlsAddressB().pkh },
      ]);

      await expect(
        decodeNativeMultisigSigningRequest(withBytes(unsignedBytes))
      ).rejects.toThrow("The signing request contains an operation from another account");
    });

    it("rejects a reveal whose public key does not match the multisig account", async () => {
      const unsignedBytes = await forge([
        {
          kind: OpKind.REVEAL,
          source: multisig.address.pkh,
          fee: "1420",
          counter: "1",
          gas_limit: "1000",
          storage_limit: "0",
          public_key: mockBlsPublicKeyB,
        },
      ]);

      await expect(
        decodeNativeMultisigSigningRequest(withBytes(unsignedBytes))
      ).rejects.toThrow("The reveal public key does not match the multisig account");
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
