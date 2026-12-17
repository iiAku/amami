import { LegalLink, LegalPage, LegalSection } from "../legal/legal-components";
import { MULTISIG_COMPARISON_PATH, TZ4_PATH } from "./constants";
import { ContractMultisigTutorialSection } from "./ContractMultisigTutorialSection";
import { NativeMultisigSigningSection } from "./NativeMultisigSigningSection";
import { NativeMultisigTutorialSection } from "./NativeMultisigTutorialSection";

export const MultisigTutorialView = () => (
  <LegalPage
    showLastUpdated={false}
    subtitle="How to create, back up and use contract and native tz4 multisigs in Amami."
    title="Multisig tutorial"
  >
    <LegalSection title="Before you start">
      <p>
        Amami supports two multisig models. Learn how they differ in{" "}
        <LegalLink href={MULTISIG_COMPARISON_PATH}>
          Compare contract and native multisig
        </LegalLink>{" "}
        and read <LegalLink href={TZ4_PATH}>Read about tz4 accounts</LegalLink> for standalone BLS
        keys.
      </p>
      <p>
        Amami coordinates native multisig setup and signing with JSON packets that you send to
        other participants yourself. There is no relay or shared inbox. Never share your seed
        phrase, secret keys or master password; JSON packets only contain public keys, proofs,
        addresses and signatures.
      </p>
    </LegalSection>
    <ContractMultisigTutorialSection />
    <NativeMultisigTutorialSection />
    <NativeMultisigSigningSection />
  </LegalPage>
);
