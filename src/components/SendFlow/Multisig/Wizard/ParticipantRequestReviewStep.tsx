import {
  type ImplicitAccount,
  type NativeMultisigAccount,
  type NativeMultisigDecodedSigningRequest,
} from "@amami/core";
import { formatPkh } from "@amami/tezos";
import { Button } from "@amami/components";

import { NativeMultisigSigningRequestDetails } from "../NativeMultisigSigningRequestDetails";
import { WizardAccountSelect } from "./WizardAccountSelect";

export const ParticipantRequestReviewStep = ({
  request,
  multisigAccount,
  localAccounts,
  selectedPkh,
  onSelectAccount,
  isExpired,
  isLoading,
  onBack,
  onSign,
}: {
  request: NativeMultisigDecodedSigningRequest;
  multisigAccount?: NativeMultisigAccount;
  localAccounts: ImplicitAccount[];
  selectedPkh: string;
  onSelectAccount: (pkh: string) => void;
  isExpired: boolean;
  isLoading: boolean;
  onBack: () => void;
  onSign: () => void;
}) => {
  const selectedAccount =
    localAccounts.find(account => account.address.pkh === selectedPkh) ?? localAccounts[0];
  const options = localAccounts.map(account => ({
    pkh: account.address.pkh,
    label: account.label,
  }));

  return (
    <>
      {multisigAccount && (
        <p className="mbe-3 text-sm text-gray-300" data-testid="signing-request-multisig-name">
          Multisig: <span className="font-semibold text-gray-100">{multisigAccount.label}</span>
        </p>
      )}

      <div className="mbs-2">
        <NativeMultisigSigningRequestDetails
          accountPkh={selectedPkh}
          isExpired={isExpired}
          request={request}
        />
      </div>

      {localAccounts.length > 1 ? (
        <div className="mbs-5">
          <WizardAccountSelect
            label="Sign as participant"
            onChange={onSelectAccount}
            options={options}
            testId="signing-participant-select"
            value={selectedPkh}
          />
        </div>
      ) : (
        <p className="mbs-5 text-sm text-gray-300" data-testid="signing-participant">
          Signing as participant:{" "}
          <span className="font-semibold text-gray-100">{selectedAccount.label}</span> ·{" "}
          <span className="font-mono text-xs">{formatPkh(selectedPkh, 10)}</span>
        </p>
      )}

      <div className="mbs-5 flex gap-2 inline-full">
        <Button
          className="flex-1"
          data-testid="back-to-request-paste"
          onClick={onBack}
          size="lg"
          type="button"
          variant="tertiary"
        >
          Back
        </Button>
        <Button
          className="flex-1"
          data-testid="sign-native-request-button"
          disabled={isExpired || !selectedPkh || isLoading}
          loading={isLoading}
          onClick={onSign}
          size="lg"
          type="button"
        >
          Sign request
        </Button>
      </div>
    </>
  );
};
