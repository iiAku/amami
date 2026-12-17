import {
  MAINNET,
  mockBlsAddress,
  mockBlsAddressB,
  mockBlsAddressC,
  mockBlsProof,
  mockBlsProofB,
  mockBlsProofC,
  mockBlsPublicKey,
  mockBlsPublicKeyB,
  mockBlsPublicKeyC,
  mockBlsSecretKeyB,
  mockBlsSecretKeyC,
  proveBlsPossession,
  signBlsMessage,
  verifyBlsPossessionProof,
} from "@amami/tezos";

import {
  type NativeMultisigPendingOperation,
  type NativeMultisigSignatureShare,
} from "./NativeMultisigTypes";
import { mockNativeMultisigAccount } from "./testUtils";
import {
  createNativeMultisigInvite,
  createNativeMultisigParticipant,
  createNativeMultisigProofFragment,
  createNativeMultisigReady,
  createNativeMultisigSignatureShare,
  createNativeMultisigSigningRequest,
  nativeMultisigAccountFromInvite,
  nativeMultisigAccountFromReady,
  parseNativeMultisigInvite,
  parseNativeMultisigParticipant,
  parseNativeMultisigProofFragment,
  parseNativeMultisigReady,
  parseNativeMultisigSignatureShare,
  parseNativeMultisigSigningRequest,
  verifyNativeMultisigProofFragment,
  verifyNativeMultisigSignatureShare,
} from "./nativeMultisigPackets";

const account = mockNativeMultisigAccount(0, { proof: mockBlsProof });
const threeParticipantAccount = mockNativeMultisigAccount(0, {
  proof: mockBlsProof,
  threshold: 3,
  signers: [
    { ...mockBlsAddress(), publicKey: mockBlsPublicKey, proof: mockBlsProof, label: "One" },
    { ...mockBlsAddressB(), publicKey: mockBlsPublicKeyB, proof: mockBlsProofB, label: "Two" },
    { ...mockBlsAddressC(), publicKey: mockBlsPublicKeyC, proof: mockBlsProofC, label: "Three" },
  ],
});
const options = { networkName: MAINNET.name, chainId: "NetX" };
const participant = {
  ...mockBlsAddressB(),
  publicKey: mockBlsPublicKeyB,
  proof: mockBlsProofB,
  label: "External",
};

describe("native multisig packets", () => {
  describe("participant package", () => {
    it("creates and parses a participant package", () => {
      const packet = createNativeMultisigParticipant(participant);

      expect(packet).toEqual({
        type: "native-multisig-participant",
        version: 1,
        address: mockBlsAddressB().pkh,
        publicKey: mockBlsPublicKeyB,
        proof: mockBlsProofB,
        label: "External",
      });
      expect(parseNativeMultisigParticipant(JSON.stringify(packet))).toEqual(packet);
    });

    it("falls back to the address when no label is stored", () => {
      const packet = createNativeMultisigParticipant({
        ...mockBlsAddress(),
        publicKey: mockBlsPublicKey,
        proof: mockBlsProof,
      });
      expect(packet.label).toBe(mockBlsAddress().pkh);
    });

    it.each([
      ["invalid JSON", "not json", "Paste a valid participant package JSON"],
      [
        "unsupported type",
        JSON.stringify({ type: "other", version: 1 }),
        "Unsupported participant package JSON",
      ],
      [
        "invalid address",
        JSON.stringify({
          type: "native-multisig-participant",
          version: 1,
          address: "tz1bad",
          publicKey: mockBlsPublicKeyB,
          proof: mockBlsProofB,
          label: "External",
        }),
        "The participant package has an invalid tz4 address",
      ],
      [
        "mismatched public key",
        JSON.stringify({
          type: "native-multisig-participant",
          version: 1,
          address: mockBlsAddressB().pkh,
          publicKey: mockBlsPublicKey,
          proof: mockBlsProof,
          label: "External",
        }),
        "The participant package public key does not match its tz4 address",
      ],
      [
        "invalid proof",
        JSON.stringify({
          type: "native-multisig-participant",
          version: 1,
          address: mockBlsAddressB().pkh,
          publicKey: mockBlsPublicKeyB,
          proof: mockBlsProof,
          label: "External",
        }),
        "The participant package proof of possession is not valid",
      ],
      [
        "missing label",
        JSON.stringify({
          type: "native-multisig-participant",
          version: 1,
          address: mockBlsAddressB().pkh,
          publicKey: mockBlsPublicKeyB,
          proof: mockBlsProofB,
          label: " ",
        }),
        "The participant package has an invalid label",
      ],
    ])("rejects %s", (_, raw, message) => {
      expect(() => parseNativeMultisigParticipant(raw)).toThrow(message);
    });
  });

  describe("invite package", () => {
    const invite = createNativeMultisigInvite(threeParticipantAccount, options);

    it("creates and parses an invite with all participants", () => {
      const parsed = parseNativeMultisigInvite(JSON.stringify(invite));

      expect(parsed).toEqual(invite);
      expect(parsed.participants).toHaveLength(3);
      expect(parsed.threshold).toBe(3);
      expect(parsed.label).toBe(threeParticipantAccount.label);
    });

    it("rejects an M-of-N definition", () => {
      const mOfN = { ...invite, threshold: 2 };
      expect(() =>
        parseNativeMultisigInvite(JSON.stringify(mOfN))
      ).toThrow("The multisig invite requires every participant to sign");
    });

    it("rejects duplicate participants", () => {
      const duplicate = {
        ...invite,
        participants: [invite.participants[0], invite.participants[0]],
      };
      expect(() =>
        parseNativeMultisigInvite(JSON.stringify(duplicate))
      ).toThrow("The multisig invite has duplicate participants");
    });

    it("rejects too few participants", () => {
      const single = { ...invite, participants: [invite.participants[0]] };
      expect(() =>
        parseNativeMultisigInvite(JSON.stringify(single))
      ).toThrow("The multisig invite has invalid participants");
    });

    it("rejects a mismatched aggregate key and address", () => {
      expect(() =>
        parseNativeMultisigInvite(
          JSON.stringify({ ...invite, publicKey: mockBlsPublicKeyB })
        )
      ).toThrow("The multisig invite public key does not match its tz4 address");
    });
  });

  describe("ready package", () => {
    it("creates, parses and converts a ready multisig", () => {
      const ready = createNativeMultisigReady(threeParticipantAccount, options);
      const parsed = parseNativeMultisigReady(JSON.stringify(ready));

      expect(parsed).toEqual(ready);
      expect(verifyBlsPossessionProof(ready.publicKey, ready.proof)).toBe(true);
      const converted = nativeMultisigAccountFromReady(parsed, "Local name");
      expect(converted).toEqual(
        expect.objectContaining({
          label: "Local name",
          proof: mockBlsProof,
          threshold: 3,
          publicKey: mockBlsPublicKey,
          address: mockBlsAddress(),
        })
      );
      expect(converted.signers).toHaveLength(3);
      expect(converted.signers[1].label).toBe("Two");
    });

    it("requires a proof", () => {
      const { proof: _proof, ...withoutProof } = createNativeMultisigReady(
        threeParticipantAccount,
        options
      );
      expect(() =>
        parseNativeMultisigReady(JSON.stringify(withoutProof))
      ).toThrow("The multisig ready package has an invalid proof");
    });

    it("rejects an invalid aggregated proof", () => {
      expect(() =>
        parseNativeMultisigReady(
          JSON.stringify({
            ...createNativeMultisigReady(threeParticipantAccount, options),
            proof: mockBlsProofB,
          })
        )
      ).toThrow("The aggregated proof is not valid for this multisig");
    });

    it("creates an incomplete account from an invite", () => {
      const invite = parseNativeMultisigInvite(
        JSON.stringify(createNativeMultisigInvite(threeParticipantAccount, options))
      );
      const converted = nativeMultisigAccountFromInvite(invite, "Local name");

      expect(converted.proof).toBeUndefined();
      expect(converted.signers.map(signer => signer.pkh)).toEqual(
        threeParticipantAccount.signers.map(signer => signer.pkh)
      );
    });

    it("cannot create ready without local proof", () => {
      expect(() =>
        createNativeMultisigReady(
          mockNativeMultisigAccount(0, { proof: undefined }),
          options
        )
      ).toThrow("The multisig proof is not available yet");
    });
  });

  describe("proof fragment package", () => {
    it("validates fragments from owned and external participants", async () => {
      const ownedFragment = await proveBlsPossession(
        mockBlsSecretKeyB,
        threeParticipantAccount.publicKey
      );
      const externalFragment = await proveBlsPossession(
        mockBlsSecretKeyC,
        threeParticipantAccount.publicKey
      );
      const ownedPacket = createNativeMultisigProofFragment(
        threeParticipantAccount,
        mockBlsAddressB().pkh,
        ownedFragment
      );
      const externalPacket = createNativeMultisigProofFragment(
        threeParticipantAccount,
        mockBlsAddressC().pkh,
        externalFragment
      );

      expect(parseNativeMultisigProofFragment(JSON.stringify(ownedPacket))).toEqual(
        ownedPacket
      );
      expect(
        verifyNativeMultisigProofFragment(
          parseNativeMultisigProofFragment(JSON.stringify(ownedPacket)),
          threeParticipantAccount
        )
      ).toEqual(ownedPacket);
      expect(
        verifyNativeMultisigProofFragment(externalPacket, threeParticipantAccount)
      ).toEqual(externalPacket);
    });

    it("rejects another multisig, unknown participant and invalid signature", async () => {
      const fragment = await proveBlsPossession(
        mockBlsSecretKeyB,
        threeParticipantAccount.publicKey
      );
      const packet = createNativeMultisigProofFragment(
        threeParticipantAccount,
        mockBlsAddressB().pkh,
        fragment
      );

      expect(() =>
        verifyNativeMultisigProofFragment(
          packet,
          mockNativeMultisigAccount(0, {
            address: mockBlsAddressB(),
            publicKey: mockBlsPublicKeyB,
          })
        )
      ).toThrow("The proof fragment belongs to another multisig");
      expect(() =>
        verifyNativeMultisigProofFragment(
          { ...packet, participant: mockBlsAddressC().pkh },
          threeParticipantAccount
        )
      ).toThrow("The proof fragment is not valid for this multisig");
      expect(() =>
        verifyNativeMultisigProofFragment(
          { ...packet, participant: "tz4unknown" as any },
          threeParticipantAccount
        )
      ).toThrow("The proof fragment belongs to an unknown participant");
      expect(() =>
        parseNativeMultisigProofFragment(
          JSON.stringify({ ...packet, signature: "not-a-signature" })
        )
      ).toThrow("The proof fragment is not a valid BLS signature");
      expect(() =>
        parseNativeMultisigProofFragment(JSON.stringify({ ...packet, type: "other" }))
      ).toThrow("Unsupported proof fragment JSON");
    });
  });

  describe("signature share package", () => {
    const proposal = {
      id: "request-1",
      multisigAddress: mockBlsAddress().pkh,
      watermarkedBytes: "03aabbcc",
      signatureShares: [],
    } as unknown as NativeMultisigPendingOperation;

    it("verifies request ID, participant and signature", async () => {
      const signature = await signBlsMessage(mockBlsSecretKeyB, "03aabbcc");
      const share = {
        requestId: "request-1",
        participant: mockBlsAddressB().pkh,
        signature,
      } satisfies NativeMultisigSignatureShare;

      expect(
        verifyNativeMultisigSignatureShare(share, threeParticipantAccount, proposal)
      ).toEqual(share);
    });

    it("rejects shares for another request, unknown participants or expired requests", async () => {
      const signature = await signBlsMessage(mockBlsSecretKeyB, "03aabbcc");
      const share = createNativeMultisigSignatureShare(
        "request-1",
        mockBlsAddressB().pkh,
        signature
      );
      expect(parseNativeMultisigSignatureShare(JSON.stringify(share))).toEqual(share);
      expect(() =>
        verifyNativeMultisigSignatureShare(
          share,
          threeParticipantAccount,
          { ...proposal, id: "request-2" }
        )
      ).toThrow("The signature share belongs to another signing request");
      expect(() =>
        verifyNativeMultisigSignatureShare(
          share,
          threeParticipantAccount,
          { ...proposal, expiresAt: 1 },
          100
        )
      ).toThrow("The signing request has expired");
      expect(() =>
        verifyNativeMultisigSignatureShare(
          { ...share, participant: mockBlsAddressC().pkh },
          threeParticipantAccount,
          proposal
        )
      ).toThrow("The signature share is not valid for this signing request");
    });

    it("rejects malformed share payloads", () => {
      expect(() => parseNativeMultisigSignatureShare("not json")).toThrow(
        "Paste a valid signature share JSON"
      );
      expect(() =>
        parseNativeMultisigSignatureShare(
          JSON.stringify({
            type: "native-multisig-signature-share",
            version: 1,
            requestId: "",
            participant: mockBlsAddressB().pkh,
            signature: mockBlsProofB,
          })
        )
      ).toThrow("The signature share has an invalid request ID");
      expect(() =>
        parseNativeMultisigSignatureShare(
          JSON.stringify({
            type: "native-multisig-signature-share",
            version: 1,
            requestId: "request-1",
            participant: "tz1bad",
            signature: mockBlsProofB,
          })
        )
      ).toThrow("The signature share has an invalid participant");
      expect(() =>
        parseNativeMultisigSignatureShare(
          JSON.stringify({
            type: "native-multisig-signature-share",
            version: 1,
            requestId: "request-1",
            participant: mockBlsAddressB().pkh,
            signature: "invalid",
          })
        )
      ).toThrow("The signature share is not a valid BLS signature");
    });
  });

  describe("signing request package", () => {
    const baseProposal: NativeMultisigPendingOperation = {
      id: "request-1",
      multisigAddress: mockBlsAddress().pkh,
      networkName: MAINNET.name,
      chainId: "NetX",
      operations: [],
      estimates: [{ storageLimit: 0, gasLimit: 1000, fee: 1420 }],
      unsignedBytes: "aabbcc",
      watermarkedBytes: "03aabbcc",
      branch: "BLockBranch",
      counter: 1,
      protocol: "Proto",
      createdAt: 1,
      expiresAt: 1893456000000,
      signatureShares: [],
    };
    const operation = {
      type: "tez" as const,
      recipient: mockBlsAddressB(),
      amount: "1000",
    };
    const proposal = { ...baseProposal, operations: [operation] };
    const request = createNativeMultisigSigningRequest(account, proposal);

    it("creates and parses a request with the ready multisig embedded", () => {
      const parsed = parseNativeMultisigSigningRequest(JSON.stringify(request));
      expect(parsed).toEqual(request);
      expect(parsed.requestId).toBe("request-1");
      expect(parsed.ready).toBeDefined();
      expect(parsed.ready?.proof).toBe(mockBlsProof);
      expect(parsed.operations).toHaveLength(1);
    });

    it("omits ready when the multisig has no proof", () => {
      const withoutProof = mockNativeMultisigAccount(0, { proof: undefined });
      const parsed = parseNativeMultisigSigningRequest(
        JSON.stringify(createNativeMultisigSigningRequest(withoutProof, proposal))
      );
      expect(parsed.ready).toBeUndefined();
    });

    it("requires a chain ID and expiry to build a request", () => {
      expect(() =>
        createNativeMultisigSigningRequest(account, { ...proposal, chainId: undefined })
      ).toThrow("The signing request is missing the network chain ID");
      expect(() =>
        createNativeMultisigSigningRequest(account, { ...proposal, expiresAt: undefined })
      ).toThrow("The signing request is missing its expiry");
    });

    it.each([
      ["legacy request without requestId", { ...request, id: "request-1", requestId: undefined }, "The signing request has an invalid ID"],
      ["invalid message type", { ...request, type: "native-multisig-proof-request" }, "Unsupported signing request"],
      ["mismatched ready network", { ...request, ready: { ...request.ready, networkName: "shadownet" } }, "The embedded multisig ready package does not match the signing request"],
      ["duplicate participants", { ...request, participants: [mockBlsAddress().pkh, mockBlsAddress().pkh] }, "The signing request has duplicate participants"],
      ["invalid participants", { ...request, participants: [mockBlsAddress().pkh] }, "The signing request has invalid participants"],
      ["invalid bytes", { ...request, unsignedBytes: "zz", watermarkedBytes: "03zz" }, "The signing request has invalid unsigned bytes"],
      ["mismatched watermark", { ...request, watermarkedBytes: "03aabbcd" }, "The signing request watermarked bytes do not match its unsigned bytes"],
      ["missing chain ID", { ...request, chainId: "" }, "The signing request has an invalid chain ID"],
      ["missing network", { ...request, networkName: " " }, "The signing request has an invalid network"],
      ["invalid branch", { ...request, branch: "" }, "The signing request has an invalid branch"],
      ["invalid counter", { ...request, counter: -1 }, "The signing request has an invalid counter"],
      ["invalid protocol", { ...request, protocol: "" }, "The signing request has an invalid protocol"],
      ["invalid expiry", { ...request, expiresAt: 0 }, "The signing request has an invalid expiry"],
      ["expiry before creation", { ...request, expiresAt: 1, createdAt: 2 }, "The signing request has an invalid expiry"],
      ["invalid operations", { ...request, operations: [] }, "The signing request has invalid operations"],
      ["invalid estimates", { ...request, estimates: [] }, "The signing request has invalid estimates"],
      ["invalid estimate value", { ...request, estimates: [{ storageLimit: 0, gasLimit: -1, fee: 1 }] }, "The signing request has invalid estimates"],
      ["invalid reveal estimate", { ...request, revealEstimate: { fee: null } }, "The signing request has an invalid reveal estimate"],
      [
        "mismatched embedded ready",
        { ...request, ready: { ...request.ready, threshold: 1 } },
        "The multisig ready package has an invalid threshold",
      ],
    ])("rejects %s", (_, value, message) => {
      expect(() =>
        parseNativeMultisigSigningRequest(JSON.stringify(value))
      ).toThrow(message);
    });
  });
});
