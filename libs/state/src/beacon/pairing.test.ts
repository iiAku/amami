import { Serializer } from "@tezos-x/octez.connect-wallet";
import { PAIRING_REQUEST_PAYLOAD, PAIRING_REQUEST_PEER_INFO } from "@amami/test-utils";

import { InvalidPairingRequestError, parsePairingRequest } from "./pairing";

describe("parsePairingRequest", () => {
  it("parses a valid pairing request", async () => {
    await expect(parsePairingRequest(PAIRING_REQUEST_PAYLOAD)).resolves.toEqual(
      PAIRING_REQUEST_PEER_INFO
    );
  });

  it("preserves the protocol version and app URL of v5 pairing requests", async () => {
    const peerInfo = {
      ...PAIRING_REQUEST_PEER_INFO,
      appUrl: "https://example.com/",
      protocolVersion: 2,
    };
    const payload = await new Serializer().serialize(peerInfo);

    await expect(parsePairingRequest(payload)).resolves.toEqual(peerInfo);
  });

  it("throws InvalidPairingRequestError for an invalid payload", async () => {
    await expect(parsePairingRequest("not a pairing request")).rejects.toBeInstanceOf(
      InvalidPairingRequestError
    );
  });
});
