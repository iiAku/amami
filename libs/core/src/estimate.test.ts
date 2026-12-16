import { GHOSTNET, makeToolkit, mockBlsProof } from "@amami/tezos";

import { makeAccountOperations } from "./AccountOperations";
import { estimate } from "./estimate";
import {
  mockBlsSecretKeyAccount,
  mockImplicitAccount,
  mockMultisigAccount,
  mockTezOperation,
} from "./testUtils";
import { executeParams } from "../../test-utils/src/executeParams";

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  makeToolkit: vi.fn(),
}));

const revealEstimateResult = {
  burnFeeMutez: 0,
  consumedMilligas: 1,
  gasLimit: 2,
  minimalFeeMutez: 3,
  operationFeeMutez: 4,
  storageLimit: 5,
  suggestedFeeMutez: 6,
  totalCost: 7,
  usingBaseFeeMutez: 8,
};

const transactionEstimateResult = {
  burnFeeMutez: 0,
  consumedMilligas: 168681,
  gasLimit: 169,
  minimalFeeMutez: 269,
  operationFeeMutez: 168.9,
  storageLimit: 0,
  suggestedFeeMutez: 289,
  totalCost: 269,
  usingBaseFeeMutez: 269,
};

const accountOperations = makeAccountOperations(mockImplicitAccount(1), mockImplicitAccount(1), [
  mockTezOperation(0),
]);

describe("estimate", () => {
  describe("Error handling", () => {
    it("propagates the estimation error", async () => {
      vi.mocked(makeToolkit).mockImplementation(
        () =>
          ({
            rpc: { getChainId: vi.fn().mockResolvedValue("NetX") },
            estimate: {
              batch: vi.fn().mockRejectedValue(new Error("Batch estimation failed")),
            },
          }) as any
      );

      await expect(() => estimate(accountOperations, GHOSTNET)).rejects.toThrow(
        "Batch estimation failed"
      );
    });
  });

  it("returns estimated operations", async () => {
    const processedEstimateResult = {
      ...accountOperations,
      network: GHOSTNET,
      chainId: "NetX",
      estimates: [executeParams({ fee: 289, gasLimit: 169 })],
    };

    vi.mocked(makeToolkit).mockImplementation(
      () =>
        ({
          rpc: { getChainId: vi.fn().mockResolvedValue("NetX") },
          estimate: {
            batch: vi.fn().mockResolvedValue([transactionEstimateResult]),
          },
        }) as any
    );

    const result = await estimate(accountOperations, GHOSTNET);

    expect(result).toEqual(processedEstimateResult);
  });

  it("can deal with the reveal estimation", async () => {
    const processedEstimateResult = {
      ...accountOperations,
      network: GHOSTNET,
      chainId: "NetX",
      estimates: [executeParams({ fee: 289, gasLimit: 169 })],
      revealEstimate: executeParams({ fee: 7, gasLimit: 2, storageLimit: 5 }),
    };

    vi.mocked(makeToolkit).mockImplementation(
      () =>
        ({
          rpc: { getChainId: vi.fn().mockResolvedValue("NetX") },
          estimate: {
            batch: vi
              .fn()
              .mockResolvedValue([revealEstimateResult, transactionEstimateResult]),
          },
        }) as any
    );

    const result = await estimate(accountOperations, GHOSTNET);

    expect(result).toEqual(processedEstimateResult);
  });

  it("aligns the reveal estimation for multisig proposals with multiple operations", async () => {
    const multisigOperations = makeAccountOperations(
      mockMultisigAccount(0),
      mockImplicitAccount(0),
      [mockTezOperation(0), mockTezOperation(1)]
    );

    vi.mocked(makeToolkit).mockImplementation(
      () =>
        ({
          rpc: { getChainId: vi.fn().mockResolvedValue("NetX") },
          estimate: {
            batch: vi
              .fn()
              .mockResolvedValue([revealEstimateResult, transactionEstimateResult]),
          },
        }) as any
    );

    const result = await estimate(multisigOperations, GHOSTNET);

    expect(result).toEqual({
      ...multisigOperations,
      network: GHOSTNET,
      chainId: "NetX",
      estimates: [executeParams({ fee: 289, gasLimit: 169 })],
      revealEstimate: executeParams({ fee: 7, gasLimit: 2, storageLimit: 5 }),
    });
  });

  it("passes the BLS proof of possession to the estimation signer", async () => {
    const blsAccount = mockBlsSecretKeyAccount();
    const blsOperations = makeAccountOperations(blsAccount, blsAccount, [mockTezOperation(0)]);
    vi.mocked(makeToolkit).mockImplementation(
      () =>
        ({
          rpc: { getChainId: vi.fn().mockResolvedValue("NetX") },
          estimate: {
            batch: vi.fn().mockResolvedValue([transactionEstimateResult]),
          },
        }) as any
    );

    await estimate(blsOperations, GHOSTNET);

    expect(makeToolkit).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "fake",
        signer: expect.objectContaining({
          pk: blsAccount.pk,
          address: blsAccount.address,
          proof: mockBlsProof,
        }),
      })
    );
  });
});
