import {
  CodeSample,
  LegalLink,
  LegalList,
  LegalPage,
  LegalSection,
} from "../legal/legal-components";

const TEZOS_ACCOUNTS_DOCS_URL = "https://octez.tezos.com/docs/active/accounts.html#tz4-bls";
const TAQUITO_REPOSITORY_URL = "https://github.com/ecadlabs/taquito";
const TAQUITO_ISSUES_URL = `${TAQUITO_REPOSITORY_URL}/issues`;
const OCTEZ_GENERATE_KEY_COMMAND = "octez-client gen keys <alias> --sig bls";

export const Tz4View = () => (
  <LegalPage
    showLastUpdated={false}
    subtitle="What tz4 (BLS) accounts are, what Amami can do with them today, and which limitations remain."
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
        Native multisig accounts use two schemes:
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
          "A tz4 key is a standalone key. Tezos does not define a standard HD derivation path from a mnemonic for BLS keys, so there is no seed phrase that restores it: keep an encrypted backup of the secret key.",
          "Ledger hardware wallets do not support tz4 accounts.",
        ]}
      />
    </LegalSection>

    <LegalSection title="What Amami supports today">
      <LegalList
        items={[
          "Import an existing tz4 secret key (BLsk or BLesk) through Import with Secret Key.",
          "Receive funds, reveal the account with its proof of possession, send tez, FA1.2/FA2 tokens and NFTs, delegate, stake, unstake and finalize unstakes.",
          "Create a native N-of-N multisig from existing tz4 accounts by aggregating their public keys through the Tezos node BLS endpoints.",
          "Collect reveal proof fragments, create local signing requests, sign with owned participants, import or copy signature shares, aggregate signatures and inject the operation.",
          "Store the encrypted secret key locally and include it in encrypted backups.",
        ]}
      />
    </LegalSection>

    <LegalSection title="Why Amami cannot generate tz4 keys yet">
      <p>
        Amami delegates cryptography to Taquito and the Tezos ecosystem instead of implementing its
        own cryptographic primitives. Taquito supports using and signing with existing BLS keys,
        generating proofs of possession and calling the BLS aggregation endpoints, but its public
        API does not yet expose generation of a new BLS keypair.
      </p>
      <p>
        You can still create a tz4 account with Octez and import its key into Amami:
      </p>
      <CodeSample>{OCTEZ_GENERATE_KEY_COMMAND}</CodeSample>
      <p>
        The command creates a fresh <code>BLsk</code> secret key, its <code>BLpk</code> public key
        and a <code>tz4</code> address. Import the secret key into Amami to use the account.
      </p>
      <p>
        Taquito is open source. If you need in-app tz4 generation, you can ask for or contribute a
        BLS key-generation API in the{" "}
        <LegalLink href={TAQUITO_ISSUES_URL}>Taquito issue tracker</LegalLink> or browse the{" "}
        <LegalLink href={TAQUITO_REPOSITORY_URL}>Taquito repository</LegalLink>. If Taquito adds a
        supported key-generation API, Amami can adopt it and remove this limitation.
      </p>
    </LegalSection>

    <LegalSection title="Current limitations">
      <LegalList
        items={[
          "Amami does not generate new tz4 keypairs; generate them outside Amami (for example with octez-client) and import them.",
          "Only N-of-N native multisig accounts are supported. M-of-N threshold multisig setup and signing are not available.",
          "Signing coordination for native multisig is manual: requests are copied as JSON and signature shares are pasted as JSON. There is no relay or shared inbox.",
          "tz4 accounts are supported as software keys only; Ledger does not support tz4.",
        ]}
      />
    </LegalSection>
  </LegalPage>
);
