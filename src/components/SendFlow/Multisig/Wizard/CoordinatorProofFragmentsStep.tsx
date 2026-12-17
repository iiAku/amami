import { type NativeMultisigAccount, type NativeMultisigProofFragment } from "@amami/core";
import { formatPkh } from "@amami/tezos";
import { Button } from "@amami/components";

import { JsonPacketPasteField } from "./JsonPacketPasteField";

const statusLabel = (
  fragment: string | undefined,
  isLocal: boolean
): "Pending" | "Generated locally" | "Received" => {
  if (!fragment) {
    return "Pending";
  }
  return isLocal ? "Generated locally" : "Received";
};

export const CoordinatorProofFragmentsStep = ({
  account,
  proofFragments,
  isLocalSigner,
  startCoordinatorFragment,
  fragmentInput,
  fragmentError,
  changeCoordinatorFragment,
  addCoordinatorFragment,
  allFragmentsReady,
  isLoading,
  onAggregate,
}: {
  account: NativeMultisigAccount;
  proofFragments: Partial<Record<string, string>>;
  isLocalSigner: (pkh: string) => boolean;
  startCoordinatorFragment: (pkh: string) => void;
  fragmentInput: { raw: string; parsed?: NativeMultisigProofFragment; error?: string };
  fragmentError?: string;
  changeCoordinatorFragment: (value: string) => void;
  addCoordinatorFragment: () => void;
  allFragmentsReady: boolean;
  isLoading: boolean;
  onAggregate: () => void;
}) => (
  <>
    <div className="flex flex-col">
      {account.signers.map(participant => {
        const fragment = proofFragments[participant.pkh];
        const local = isLocalSigner(participant.pkh);
        return (
          <div
            className="
              flex items-center justify-between gap-3 border-bs border-gray-800
              py-3
              first:border-transparent
            "
            data-testid={`proof-fragment-row-${participant.pkh}`}
            key={participant.pkh}
          >
            <div className="min-inline-0">
              <p className="truncate text-sm font-semibold text-gray-100">
                {participant.label?.trim() || formatPkh(participant.pkh, 8)}
              </p>
              <p className="font-mono text-xs text-gray-450">
                {formatPkh(participant.pkh, 10)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="text-xs text-gray-300">
                {statusLabel(fragment, local)}
              </span>
              {local && !fragment && (
                <Button
                  data-testid={`generate-proof-fragment-${participant.pkh}`}
                  onClick={() => startCoordinatorFragment(participant.pkh)}
                  size="sm"
                  type="button"
                  variant="secondary"
                >
                  Generate fragment
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>

    <div className="mbs-5">
      <p className="mbe-2 text-sm font-semibold text-gray-200">
        External participant proof fragments
      </p>
      <JsonPacketPasteField
        error={fragmentError ?? fragmentInput.error}
        label="Proof fragment JSON"
        onChange={changeCoordinatorFragment}
        placeholder='{"type":"native-multisig-proof-fragment",...}'
        testId="proof-fragment-json"
        value={fragmentInput.raw}
      />
      <Button
        className="mbs-2 inline-full"
        data-testid="add-proof-fragment-button"
        disabled={!fragmentInput.parsed}
        onClick={addCoordinatorFragment}
        size="md"
        type="button"
        variant="secondary"
      >
        Add fragment
      </Button>
    </div>

    <Button
      className="mbs-5 inline-full"
      data-testid="aggregate-proof-button"
      disabled={!allFragmentsReady || isLoading}
      loading={isLoading}
      onClick={onAggregate}
      size="lg"
      type="button"
    >
      Aggregate & save proof
    </Button>
  </>
);
