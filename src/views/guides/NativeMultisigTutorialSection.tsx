import { LegalList, LegalSection } from "../legal/legal-components";

export const NativeMultisigTutorialSection = () => (
  <LegalSection title="Native tz4 multisig tutorial">
    <p>
      A native tz4 multisig is an implicit account controlled by several BLS keys. Each
      participant needs a <code>tz4</code> account with its proof: create one with{" "}
      <code>Generate tz4 address</code> or import a <code>BLsk</code>/<code>BLesk</code> key
      with <code>Import with Secret Key</code> from <code>Add Account</code>.
    </p>
    <p>
      tz4 keys are standalone: they are not derived from the seed phrase, and Ledger hardware
      wallets do not support tz4. Back up the secret key or an encrypted Amami backup. Amami
      supports native multisig only as N-of-N (all participants must sign every operation);
      M-of-N setup and signing are not implemented. At least 2 participants are required, and
      setup and signing coordinate participants with JSON packets.
    </p>

    <p>
      <strong>Coordinator setup</strong>
    </p>
    <LegalList
      items={[
        <>
          Open <code>Create New Multisig</code>, choose <code>Native tz4 Multisig (BLS)</code> and
          then <code>Create multisig as coordinator</code>.
        </>,
        <>
          On <code>Select participants</code>, tick your own tz4 accounts and paste each external
          participant&apos;s <code>native-multisig-participant</code> JSON in{" "}
          <code>Participant package JSON</code> with <code>Add participant</code>. Press{" "}
          <code>Review multisig</code>.
        </>,
        <>
          On <code>Review multisig</code>, verify the <code>Multisig address (tz4)</code> and the{" "}
          <code>Signatures required:</code> N-of-N threshold, choose the{" "}
          <code>Local multisig name</code> and press <code>Create multisig</code>.
        </>,
        <>
          On <code>Share invite</code>, copy <code>JSON for each participant</code> with{" "}
          <code>Copy invite JSON</code> (<code>native-multisig-invite</code>), send it to every
          participant and press <code>Done, I&apos;ve sent it</code>.
        </>,
        <>
          On <code>Collect proof fragments</code>, press <code>Generate fragment</code> for each
          local signer and sign with the password. Paste external{" "}
          <code>native-multisig-proof-fragment</code> JSON with <code>Add fragment</code>, then
          press <code>Aggregate &amp; save proof</code>.
        </>,
        <>
          On <code>Multisig ready</code>, copy <code>JSON for each participant</code> with{" "}
          <code>Copy final JSON</code> (<code>native-multisig-ready</code>), send it to every
          participant and press <code>Finish</code>. You can regenerate and copy that JSON later
          from the account menu&apos;s <code>Final proof</code>.
        </>,
      ]}
    />

    <p>
      <strong>Participant setup</strong>
    </p>
    <LegalList
      items={[
        <>
          Open <code>Create New Multisig</code>, choose <code>Native tz4 Multisig (BLS)</code> and
          then <code>Join a multisig as participant</code>.
        </>,
        <>
          On <code>Share your tz4 account</code>, select your tz4 account, press{" "}
          <code>Copy participant JSON</code> (<code>JSON for coordinator</code>) and send it to
          the coordinator. When you have the invite, press <code>Continue</code>.
        </>,
        <>
          On <code>Add multisig invite</code>, paste the coordinator&apos;s{" "}
          <code>native-multisig-invite</code> in <code>Multisig invite JSON</code>, press{" "}
          <code>Continue</code>, review the multisig details and press{" "}
          <code>Add multisig to my Amami</code>.
        </>,
        <>
          On <code>Generate proof fragment</code>, select <code>Signing as participant</code> if
          you own several signers. Press <code>Generate fragment</code> for every local
          participant, sign with the password and send each{" "}
          <code>Copy proof fragment JSON</code> to the coordinator. <code>Continue</code> stays
          disabled until the progress shows all local participant fragments generated.
        </>,
        <>
          On <code>Complete multisig</code>, paste the coordinator&apos;s{" "}
          <code>native-multisig-ready</code> JSON in <code>Multisig ready JSON</code>, press{" "}
          <code>Save multisig proof</code> and then <code>Finish</code>. You can postpone with{" "}
          <code>Complete later</code> and resume later with <code>Continue setup</code>.
        </>,
      ]}
    />
  </LegalSection>
);
