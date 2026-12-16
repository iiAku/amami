import {
  type NativeMultisigAccount,
  type NativeMultisigPendingOperation,
  aggregateNativeMultisigSignature,
  injectNativeMultisigProposal,
  signNativeMultisigProposal,
  totalFee,
} from "@amami/core";
import {
  multisigsActions,
  useAppDispatch,
  useAsyncActionHandler,
  useFindNetwork,
  useGetImplicitAccountSafe,
  useGetNativePendingProposals,
  useGetSecretKey,
  useSelectedNetwork,
} from "@amami/state";
import { type RawPkh, prettyTezAmount } from "@amami/tezos";
import { Button, Dialog, Textarea, useDynamicModalActions } from "@amami/components";
import { CustomError } from "@amami/utils";
import { ValidationResult, validateSignature } from "@taquito/utils";

import { useState } from "react";

import { CheckmarkIcon } from "../../../assets/icons";
import { useIsExpired } from "../../../hooks/useIsExpired";
import { MultisigParticipantRow } from "../../AccountDrawer/AssetsPanel/MultisigPendingOperations/MultisigParticipantRow";
import { BatchOperationList } from "../../OperationDetails/BatchOperationList";
import { DetailRow } from "../../DetailRow";
import { EnterPassword } from "../../Onboarding/masterPassword/password/EnterPassword";
import { useToast } from "../../../hooks/useToast";
import { AddressField } from "../AddressField";
import { SignPageHeader } from "../SignPageHeader";
import { SuccessStep } from "../SuccessStep";

type RequestPayload = {
  participant: RawPkh;
  signature: string;
};

const parseImportedShare = (raw: string): RequestPayload => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new CustomError("Paste a valid signature share JSON");
  }
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    typeof (parsed as any).participant !== "string" ||
    typeof (parsed as any).signature !== "string"
  ) {
    throw new CustomError("Signature share must contain participant and signature");
  }
  const { participant, signature } = parsed as RequestPayload;
  if (validateSignature(signature) !== ValidationResult.VALID) {
    throw new CustomError("The signature share is not a valid BLS signature");
  }
  return { participant, signature };
};

export const NativeMultisigProposalModal = ({
  account,
  proposalId,
}: {
  account: NativeMultisigAccount;
  proposalId: string;
}) => {
  const dispatch = useAppDispatch();
  const getPendingProposals = useGetNativePendingProposals();
  const findNetwork = useFindNetwork();
  const selectedNetwork = useSelectedNetwork();
  const getImplicitAccount = useGetImplicitAccountSafe();
  const getSecretKey = useGetSecretKey();
  const { openWith } = useDynamicModalActions();
  const toast = useToast();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const [passwordFor, setPasswordFor] = useState<RawPkh | undefined>();
  const [importValue, setImportValue] = useState("");

  const proposal = getPendingProposals(account).find(({ id }) => id === proposalId);
  const isExpired = useIsExpired(proposal?.expiresAt);
  if (!proposal) {
    return (
      <Dialog.Positioner>
        <Dialog.Content>
          <Dialog.CloseTrigger aria-label="Close" />
          <div className="p-6 text-center text-sm text-gray-300">
            This signing request is no longer available.
          </div>
        </Dialog.Content>
      </Dialog.Positioner>
    );
  }

  const network = findNetwork(proposal.networkName) ?? selectedNetwork;

  const isOwnedBlsAccount = (pkh: RawPkh) => {
    const owned = getImplicitAccount(pkh);
    return owned?.type === "secret_key" && owned.curve === "bls" ? owned : undefined;
  };

  const saveProposal = (updated: NativeMultisigPendingOperation) =>
    dispatch(multisigsActions.setNativePendingProposal(updated));

  const signAsParticipant = (pkh: RawPkh, password: string) =>
    handleAsyncAction(async () => {
      const owned = isOwnedBlsAccount(pkh);
      if (!owned) {
        throw new CustomError("This participant is not stored in this wallet");
      }
      const secretKey = await getSecretKey(owned, password);
      const signature = await signNativeMultisigProposal(secretKey, proposal);
      saveProposal({
        ...proposal,
        signatureShares: [
          ...proposal.signatureShares.filter(share => share.participant !== pkh),
          { participant: pkh, signature },
        ],
        aggregatedSignature: undefined,
      });
      setPasswordFor(undefined);
    });

  const copySignatureShare = (share: { participant: RawPkh; signature: string }) =>
    handleAsyncAction(async () => {
      await navigator.clipboard.writeText(JSON.stringify(share, null, 2));
      toast({ description: "Signature share copied to clipboard.", status: "success" });
    });

  const importShare = () =>
    handleAsyncAction(() => {
      const share = parseImportedShare(importValue);
      if (!account.signers.some(signer => signer.pkh === share.participant)) {
        throw new CustomError("The signature belongs to an unknown participant");
      }
      saveProposal({
        ...proposal,
        signatureShares: [
          ...proposal.signatureShares.filter(
            ({ participant }) => participant !== share.participant
          ),
          share,
        ],
        aggregatedSignature: undefined,
      });
      setImportValue("");
      return Promise.resolve();
    });

  const aggregate = () =>
    handleAsyncAction(async () => {
      const aggregateSignature = await aggregateNativeMultisigSignature(
        account,
        proposal,
        network
      );
      saveProposal({ ...proposal, aggregatedSignature: aggregateSignature });
      toast({ description: "Signatures aggregated.", status: "success" });
    });

  const inject = () =>
    handleAsyncAction(async () => {
      if (!proposal.aggregatedSignature) {
        throw new CustomError("Aggregate the signatures first");
      }
      const hash = await injectNativeMultisigProposal(
        account,
        proposal,
        proposal.aggregatedSignature,
        network
      );
      dispatch(
        multisigsActions.removeNativePendingProposal({
          multisigAddress: proposal.multisigAddress,
          id: proposal.id,
        })
      );
      await openWith(<SuccessStep hash={hash} network={network} />, { size: "sm" });
    });

  const copyRequest = () =>
    handleAsyncAction(async () => {
      const request = {
        type: "native-multisig-request",
        version: 1,
        id: proposal.id,
        multisigAddress: proposal.multisigAddress,
        multisigPublicKey: account.publicKey,
        networkName: proposal.networkName,
        watermarkedBytes: proposal.watermarkedBytes,
        unsignedBytes: proposal.unsignedBytes,
        branch: proposal.branch,
        counter: proposal.counter,
        protocol: proposal.protocol,
        createdAt: proposal.createdAt,
        expiresAt: proposal.expiresAt,
        estimates: proposal.estimates,
        revealEstimate: proposal.revealEstimate,
        operations: proposal.operations,
      };
      await navigator.clipboard.writeText(JSON.stringify(request, null, 2));
      toast({ description: "Signing request copied to clipboard.", status: "success" });
    });

  if (passwordFor) {
    return (
      <Dialog.Positioner>
        <Dialog.Content>
          <Dialog.CloseTrigger aria-label="Close" />
          <EnterPassword
            isLoading={isLoading}
            onSubmit={password => void signAsParticipant(passwordFor, password)}
          />
        </Dialog.Content>
      </Dialog.Positioner>
    );
  }

  const allSigned = account.signers.every(signer =>
    proposal.signatureShares.some(share => share.participant === signer.pkh)
  );

  return (
    <Dialog.Positioner>
      <Dialog.Content className="flex flex-col max-block-[calc(100vh-4rem)]">
        <form
          className="flex flex-1 flex-col min-block-0"
          onSubmit={event => event.preventDefault()}
        >
          <div className="shrink-0">
            <SignPageHeader
              description="Collect every participant's signature share, aggregate them and submit the operation."
              mode={proposal.operations.length > 1 ? "batch" : "single"}
              network={network}
              operationsType="native_multisig"
              title="Native Multisig Request"
            />
          </div>
          <Dialog.Body className="flex-1 overflow-y-auto pe-2 min-block-0">
            <AddressField address={account.address} label="Multisig" />

            <div className="mbs-5">
              <DetailRow
                data-testid="native-request-id"
                label="Request ID"
                value={<span className="font-mono">{proposal.id}</span>}
              />
              <DetailRow
                className="border-transparent"
                label="Fee"
                value={
                  <span className="font-mono" data-testid="fee">
                    {prettyTezAmount(totalFee(proposal.estimates, proposal.revealEstimate))}
                  </span>
                }
              />
              {isExpired && (
                <p className="
                  mbs-2 rounded-md bg-orange/10 p-3 text-sm text-orange-light
                ">
                  This request has expired. Create a new signing request to continue.
                </p>
              )}
            </div>

            <div className="mbs-5">
              <p className="mbe-1 font-mono text-xs text-gray-400">Operations</p>
              <BatchOperationList operations={proposal.operations} />
            </div>

            <div className="mbs-5 flex flex-col">
              {account.signers.map(participant => {
                const share = proposal.signatureShares.find(
                  ({ participant: pkh }) => pkh === participant.pkh
                );
                const owned = isOwnedBlsAccount(participant.pkh);
                return (
                  <MultisigParticipantRow address={participant} key={participant.pkh}>
                    {share ? (
                      <div className="flex items-center gap-2">
                        <div className="
                          flex items-center gap-1 text-sm text-gray-300
                        ">
                          <CheckmarkIcon className="block-4 inline-4" />
                          Signed
                        </div>
                        {owned && (
                          <Button
                            data-testid={`copy-share-${participant.pkh}`}
                            onClick={() => void copySignatureShare(share)}
                            size="sm"
                            type="button"
                            variant="tertiary"
                          >
                            Copy share
                          </Button>
                        )}
                      </div>
                    ) : owned ? (
                      <Button
                        data-testid={`sign-request-${participant.pkh}`}
                        onClick={() => setPasswordFor(participant.pkh)}
                        size="sm"
                        type="button"
                      >
                        Sign
                      </Button>
                    ) : (
                      <span className="text-sm text-gray-450">Awaiting signature</span>
                    )}
                  </MultisigParticipantRow>
                );
              })}
            </div>

            <div className="mbs-5">
              <p className="mbe-2 text-sm font-semibold">Exchange signatures</p>
              <Button
                className="mbs-2 inline-full"
                disabled={isLoading}
                onClick={() => void copyRequest()}
                size="lg"
                type="button"
                variant="tertiary"
              >
                Copy signing request
              </Button>
              <div className="mbs-4">
                <Textarea
                  aria-label="Import signature share"
                  className="font-mono text-xs min-block-24"
                  data-testid="import-signature-share"
                  onChange={event => setImportValue(event.target.value)}
                  placeholder='{"participant":"tz4...","signature":"BLsig..."}'
                  value={importValue}
                />
                <Button
                  className="mbs-2 inline-full"
                  disabled={!importValue.trim()}
                  loading={isLoading}
                  onClick={() => void importShare()}
                  size="lg"
                  type="button"
                  variant="tertiary"
                >
                  Add signature share
                </Button>
              </div>
            </div>

            <Button
              className="mbs-2 inline-full"
              disabled={isLoading}
              onClick={() =>
                dispatch(
                  multisigsActions.removeNativePendingProposal({
                    multisigAddress: proposal.multisigAddress,
                    id: proposal.id,
                  })
                )
              }
              size="sm"
              type="button"
              variant="unstyled"
            >
              Discard request
            </Button>
          </Dialog.Body>
          <Dialog.Footer className="shrink-0">
            {!proposal.aggregatedSignature ? (
              <Button
                className="inline-full"
                disabled={!allSigned || isExpired}
                loading={isLoading}
                onClick={() => void aggregate()}
                size="lg"
                type="button"
              >
                Aggregate signatures
              </Button>
            ) : (
              <Button
                className="inline-full"
                disabled={isExpired}
                loading={isLoading}
                onClick={() => void inject()}
                size="lg"
                type="button"
              >
                Submit operation
              </Button>
            )}
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
