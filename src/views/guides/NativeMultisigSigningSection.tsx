import { LegalList, LegalSection } from "../legal/legal-components";

export const NativeMultisigSigningSection = () => (
  <LegalSection title="Signing with a native tz4 multisig">
    <LegalList
      items={[
        <>
          <strong>Coordinator:</strong> from the native multisig account use the normal{" "}
          <code>Send</code>, delegation or staking flow. On the review step press{" "}
          <code>Create signing request</code> (or <code>Create batch signing request</code>) and
          copy <code>JSON for each participant</code> with <code>Copy request JSON</code>. Send
          it to every participant and press <code>Continue to signatures</code>.
        </>,
        <>
          <strong>Collect signatures:</strong> tick local signers and press{" "}
          <code>Sign selected with password</code>, then paste external{" "}
          <code>native-multisig-signature-share</code> JSON with <code>Add signature share</code>.
          Wait for the <code>N of N signatures</code> counter to complete and press{" "}
          <code>Submit operation</code>. The first operation automatically includes the reveal
          with the aggregated proof.
        </>,
        <>
          <strong>Participant:</strong> open the account menu and press <code>Sign request</code>.
          Paste the <code>native-multisig-request</code> JSON in <code>Signing request JSON</code>{" "}
          and press <code>Continue</code>. On <code>Review &amp; sign</code>, choose{" "}
          <code>Sign as participant</code> when you own several signers, check the decoded
          operations and press <code>Sign request</code> with your password. On{" "}
          <code>Your signature is ready</code>, copy <code>JSON for coordinator</code> with{" "}
          <code>Copy signature JSON</code>, send it back and press <code>Done</code>.
        </>,
        <>
          <strong>Expired and pending requests:</strong> an expired request shows{" "}
          <code>This request has expired</code>; press <code>Generate new request</code> to
          rebuild it with the same operations. In the multisig account&apos;s{" "}
          <code>Pending</code> tab, press <code>Continue request</code> to resume collecting
          signatures or <code>Cancel request</code> to discard it.
        </>,
        <>
          <strong>Incomplete setup:</strong> unfinished native multisig setups show{" "}
          <code>Complete multisig proof</code> or <code>Complete multisig setup</code> prompts and
          a <code>Continue setup</code> button. Network and chain checks require switching to the
          network saved for that setup before adding participants, aggregating proofs, signing or
          submitting an operation.
        </>,
      ]}
    />
  </LegalSection>
);
