import { type MultisigAccount } from "@amami/core";

import { PublicInfoRow } from "../../PublicInfoRow";

export const ContractMultisigInfo = ({ account }: { account: MultisigAccount }) => (
  <>
    <PublicInfoRow
      label="Threshold"
      testId="contract-threshold"
      value={`${account.threshold} of ${account.signers.length}`}
    />
    <p className="mbs-5 mbe-1 font-mono text-xs text-gray-400">Approvers</p>
    {account.signers.map((signer, index) => (
      <PublicInfoRow
        copyLabel={`Copy approver ${index + 1} address`}
        key={signer.pkh}
        label={`Approver ${index + 1}`}
        testId={`approver-${index}`}
        value={signer.pkh}
      />
    ))}
  </>
);
