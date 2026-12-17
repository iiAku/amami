import {
  LegalLink,
  LegalList,
  LegalPage,
  LegalSection,
} from "../legal/legal-components";
import { MULTISIG_TUTORIAL_PATH } from "./constants";

export const MultisigComparisonView = () => (
  <LegalPage
    showLastUpdated={false}
    subtitle="How Amami's contract multisig and native tz4 multisig differ."
    title="Contract vs native multisig"
  >
    <LegalSection title="Contract multisig">
      <p>
        Contract multisigs are smart contracts (KT1) with on-chain code and storage. They can
        configure custom M-of-N approval rules and are managed through Amami&apos;s proposal and
        approval flow.
      </p>
      <LegalList
        items={[
          "Any M of the N signers can approve or execute a proposed operation, depending on the contract threshold.",
          "Operations are proposed to the contract and become executable after collecting enough on-chain approvals.",
          "The contract address starts with KT1; contract accounts cannot stake like implicit accounts.",
        ]}
      />
    </LegalSection>

    <LegalSection title="Native tz4 multisig">
      <p>
        Native tz4 multisigs are implicit accounts with no contract code or storage. Amami
        supports them only as N-of-N (all participants must sign every operation) using signature
        aggregation; setup and signing use JSON packets.
      </p>
      <p>
        Native tz4 multisig keys are standalone BLS keys: each participant needs a reveal proof of
        possession for the first operation, and the keys are not derived from the seed phrase or
        supported by Ledger.
      </p>
      <p>
        Unlike contract accounts, native tz4 multisigs can delegate and stake like other implicit
        accounts.
      </p>
    </LegalSection>

    <LegalSection title="Choosing between them">
      <LegalList
        items={[
          "Choose a contract multisig when you need a custom threshold or on-chain approval rules.",
          "Choose a native tz4 multisig when you need a simpler N-of-N implicit account with delegation and staking support; coordination is manual and requires every participant to sign every operation.",
        ]}
      />
    </LegalSection>

    <LegalSection title="Step-by-step tutorial">
      <p>
        Follow the{" "}
        <LegalLink href={MULTISIG_TUTORIAL_PATH}>
          Step-by-step multisig tutorial
        </LegalLink>{" "}
        for both creation and signing workflows.
      </p>
    </LegalSection>
  </LegalPage>
);
