import { LegalList, LegalSection } from "../legal/legal-components";

export const ContractMultisigTutorialSection = () => (
  <LegalSection title="Contract multisig tutorial">
    <p>
      A contract multisig is an on-chain <code>KT1</code> account with its own approval
      threshold. You create and manage it from Amami like any other account.
    </p>
    <LegalList
      items={[
        <>
          <strong>Create the contract:</strong> open <code>Create New Multisig</code> and choose{" "}
          <code>Contract Multisig</code>. Enter an <code>Account Name</code> and press{" "}
          <code>Continue</code>.
        </>,
        <>
          <strong>Choose signers and threshold:</strong> on <code>Select Approvers</code>, use{" "}
          <code>+ Add Approver</code> to add each participant&apos;s Tezos address and set{" "}
          <code>Min No. of approvals:</code> out of the total signers. Press <code>Review</code>.
        </>,
        <>
          <strong>Pay the origination fee:</strong> on <code>Review &amp; Submit</code>, choose the{" "}
          <code>Creation Fee Payer</code>, check the approvers and threshold, then press{" "}
          <code>Submit Contract</code>. Wait for the transaction to be confirmed.
        </>,
        <>
          <strong>Fund the multisig:</strong> send tez or tokens to the new <code>KT1</code>{" "}
          contract address before proposing operations.
        </>,
        <>
          <strong>Propose an operation:</strong> select the contract account and use the normal{" "}
          <code>Send</code>, delegation, staking or token flows. After the proposer signs it, the
          operation appears in the contract account&apos;s <code>Pending</code> tab.
        </>,
        <>
          <strong>Approve:</strong> each signer opens the account, goes to <code>Pending</code>{" "}
          and presses <code>Approve</code> on the operation. Review the proposed operations and
          sign <code>Approve transaction</code> with the signer&apos;s password.
        </>,
        <>
          <strong>Execute:</strong> once the configured number of approvals is reached, a signer
          presses <code>Execute</code> on the pending operation and signs{" "}
          <code>Execute transaction</code> to send it on-chain.
        </>,
      ]}
    />
    <p>
      Approving and executing are transactions paid by the signer, so keep the signer accounts
      funded. Contract multisigs are smart contracts (<code>KT1</code>) and cannot stake like
      implicit accounts.
    </p>
  </LegalSection>
);
