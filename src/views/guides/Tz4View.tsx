import {
  CodeSample,
  LegalLink,
  LegalList,
  LegalPage,
  LegalSection,
} from "../legal/legal-components";

const TEZOS_ACCOUNTS_DOCS_URL = "https://octez.tezos.com/docs/active/accounts.html#tz4-bls";
const OCTEZ_GENERATE_KEY_COMMAND = "octez-client gen keys <alias> --sig bls";

export const Tz4View = () => (
  <LegalPage
    showLastUpdated={false}
    subtitle="What tz4 (BLS) accounts are, how Amami creates and backs them up, and which limitations remain."
    title="tz4 accounts"
  >
    <LegalSection title="What is a tz4 account?">
      <p>
        A <code>tz4</code> account is a Tezos implicit account whose keypair uses the{" "}
        <LegalLink href={TEZOS_ACCOUNTS_DOCS_URL}>BLS12-381 signature scheme</LegalLink>. Like{" "}
        <code>tz1</code>, <code>tz2</code> and <code>tz3</code> accounts, it is controlled by a
        key rather than contract code, so it can hold and transfer tez and tokens, delegate, stake
        and even bake. Its public key hash is encoded with the <code>tz4</code> prefix.
      </p>
      <p>
        BLS signatures can be aggregated into a single signature. Tezos uses that property for
        native multisig accounts and, for bakers, to compress consensus attestations.
      </p>
    </LegalSection>

    <LegalSection title="Native multisig accounts">
      <p>
        A native multisig is a normal <code>tz4</code> implicit account controlled collectively by
        several participants. Unlike a multisig smart contract (<code>KT1</code>), it has no code
        or storage and behaves like any other user account, including for delegation and staking.
        Tezos defines two signing schemes for native multisig accounts:
      </p>
      <LegalList
        items={[
          <>
            <strong>N-of-N (signature aggregation)</strong>: all N participants must sign every
            operation. The account is created by aggregating the participants&apos; existing{" "}
            <code>tz4</code> public keys and proofs of possession.
          </>,
          <>
            <strong>M-of-N (threshold signatures)</strong>: any M of the N participants can sign.
            The account key is generated and split into secret shares distributed to participants.
          </>,
        ]}
      />
      <p>
        Amami currently supports only <strong>N-of-N (signature aggregation)</strong>. M-of-N
        setup and signing are not implemented in Amami.
      </p>
      <p>
        Before its first operation, a <code>tz4</code> account must be revealed with a proof of
        possession. For a native multisig, the reveal proof is built from the participants&apos;
        proofs over the aggregate key.
      </p>
      <p>
        To coordinate a reveal without a shared device, the multisig coordinator copies a reveal
        proof request from the multisig. Each participant opens the menu on their own{" "}
        <code>tz4</code> account, selects Sign reveal proof, pastes the request, enters their
        password and copies the generated fragment. The coordinator pastes the fragments in Reveal
        Multisig and saves the aggregated reveal proof.
      </p>
      <p>
        Signing requests for operations follow the same manual coordination: the coordinator copies
        a signing request from a native multisig proposal. Each participant opens the menu on their
        own <code>tz4</code> account, selects Sign operation request, pastes the request, enters
        their password and copies the resulting signature share JSON back to the coordinator, who
        adds it before submitting the operation.
      </p>
    </LegalSection>

    <LegalSection title="Keys, addresses and backups">
      <LegalList
        items={[
          <>
            <code>BLsk...</code> is an unencrypted BLS secret key; <code>BLesk...</code> is the
            same key protected by a password.
          </>,
          <>
            <code>BLpk...</code> is the public key, <code>BLsig...</code> is used for signatures and
            proofs of possession, and <code>tz4...</code> is the address derived from the public
            key.
          </>,
          "Tezos does not define a standard HD derivation path from a mnemonic for BLS keys. A tz4 key is a standalone key: your seed phrase does not restore it, so keep a backup of its secret key or of your encrypted Amami backup.",
          "Ledger hardware wallets do not support tz4 accounts.",
        ]}
      />
    </LegalSection>

    <LegalSection title="Generating tz4 addresses in Amami">
      <p>
        Amami can generate a fresh <code>tz4</code> keypair locally using secure randomness. The
        key is independent of any seed phrase: it is not derived from your 24 words. Amami
        encrypts the secret key with your master password and includes it in encrypted backups.
      </p>
      <p>
        To create one, open <code>Add Account</code> (or the initial onboarding) and choose{" "}
        <code>Generate tz4 address</code>. Pick a name and your master password; Amami generates
        the key locally and shows its <code>BLsk</code> secret key during the backup step, with
        show/hide and copy controls. After you confirm you have saved it, the address is added to
        your wallet and Amami will not show that key again. Because it is not part of your seed
        phrase, store it safely or keep an encrypted Amami backup.
      </p>
      <p>
        To restore a generated tz4 address, import its <code>BLsk</code>/<code>BLesk</code> key
        through <code>Import with Secret Key</code> or restore an Amami backup. You can still
        create keys outside Amami, for example with Octez, and import them:
      </p>
      <CodeSample>{OCTEZ_GENERATE_KEY_COMMAND}</CodeSample>
    </LegalSection>

    <LegalSection title="What Amami supports today">
      <LegalList
        items={[
          "Generate a fresh tz4 keypair locally with Generate tz4 address, and back up its BLsk key during the creation flow.",
          "Import an existing tz4 secret key (BLsk or BLesk) through Import with Secret Key.",
          "Receive funds, reveal the account with its proof of possession, send tez, FA1.2/FA2 tokens and NFTs, delegate, stake, unstake and finalize unstakes.",
          "Create a native N-of-N multisig from existing tz4 accounts by aggregating their public keys through the Tezos node BLS endpoints.",
          "Collect reveal proof fragments, create local signing requests, sign with owned participants, import or copy signature shares, aggregate signatures and inject the operation.",
          "Store the encrypted secret key locally and include it in encrypted backups.",
        ]}
      />
    </LegalSection>

    <LegalSection title="Current limitations">
      <LegalList
        items={[
          "tz4 accounts are standalone keys: no seed phrase restores them, and Amami only shows a newly generated secret key during the initial backup step. After confirmation, the key can only be restored from your saved copy or an encrypted backup.",
          "Only N-of-N native multisig accounts are supported. M-of-N threshold multisig setup and signing are not available.",
          "Signing coordination for native multisig is manual: requests are copied as JSON and signature shares are pasted as JSON. There is no relay or shared inbox.",
          "tz4 accounts are supported as software keys only; Ledger does not support tz4.",
        ]}
      />
    </LegalSection>
  </LegalPage>
);
