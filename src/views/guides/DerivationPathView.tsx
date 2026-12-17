import { CURVE_PATH } from "./constants";
import {
  CodeSample,
  LegalLink,
  LegalList,
  LegalPage,
  LegalSection,
} from "../legal/legal-components";

const BIP44_URL = "https://github.com/bitcoin/bips/blob/master/bip-0044.mediawiki";
const SLIP44_URL = "https://github.com/satoshilabs/slips/blob/master/slip-0044.md";

export const DerivationPathView = () => (
  <LegalPage
    showLastUpdated={false}
    subtitle="How Amami turns one seed phrase into many Tezos accounts."
    title="Derivation paths"
  >
    <LegalSection title="One seed, many keys">
      <p>
        Amami is a hierarchical deterministic (HD) wallet. Every account is derived from the same
        seed phrase, and a derivation path is the route that tells the wallet which key to derive.
        The same seed, path and signing curve always produce the same key; change the path and you
        get a different account.
      </p>
    </LegalSection>

    <LegalSection title="Anatomy of a Tezos path">
      <p>
        Amami uses <LegalLink href={BIP44_URL}>BIP-44</LegalLink> paths with the Tezos coin type
        from the <LegalLink href={SLIP44_URL}>SLIP-44 registry</LegalLink>. The default path for the
        first account is:
      </p>
      <CodeSample>{"m/44'/1729'/0'/0'"}</CodeSample>
      <LegalList
        items={[
          <>
            <code>m</code>: the master key generated from your seed phrase.
          </>,
          <>
            <code>{"44'"}</code>: the BIP-44 purpose.
          </>,
          <>
            <code>{"1729'"}</code>: the Tezos coin type.
          </>,
          <>
            <code>{"0'"}</code>: the account index. Amami increments it to derive more accounts:{" "}
            <code>{"m/44'/1729'/1'/0'"}</code>, <code>{"m/44'/1729'/2'/0'"}</code>, and so on.
          </>,
          <>
            <code>{"0'"}</code>: the final level used by Amami&apos;s default template.
          </>,
        ]}
      />
      <p>
        The apostrophe means hardened derivation, a one-way step recommended for the upper levels
        of a path. Other wallets use different layouts below <code>{"44'/1729'/"}</code>, so Amami
        also offers alternative templates for compatibility.
      </p>
    </LegalSection>

    <LegalSection title="Why the path matters when restoring">
      <p>
        The seed phrase alone does not identify an account: the wallet also needs the same
        derivation path (and signing curve) to reproduce the same key. If you restore a seed phrase
        and an account is missing, the wallet is probably using a different path. Select the path
        used by the original wallet to recover it.
      </p>
    </LegalSection>

    <LegalSection title="Default or custom in Amami">
      <p>
        Keep <strong>Default Path</strong> unless you are recovering accounts created with a custom
        path. Amami validates that custom paths start with <code>{"44'/1729'/"}</code>.
      </p>
      <p>
        With one of the default templates, Amami stores the pattern so it can derive the next
        accounts. If you enter a custom path for a mnemonic, Amami imports that single key instead
        of an HD account group; write the path down if you want to recover it later.
      </p>
    </LegalSection>

    <LegalSection title="Signing curves: tz1, tz2 and tz3">
      <p>
        In the derivation path and curve screen you can choose the signing curve used to derive
        the account. <code>Ed25519</code> is the default and produces <code>tz1</code> addresses;{" "}
        <code>Secp256k1</code> produces <code>tz2</code> addresses; and <code>P-256</code>{" "}
        produces <code>tz3</code> addresses.
      </p>
      <p>
        All three curves provide comparable classical security (around 128 bits). Ed25519 is
        recommended by default for compatibility with the wider Tezos ecosystem. To restore an
        account, use the same curve and derivation path that were used to create it. See{" "}
        <LegalLink href={CURVE_PATH}>Signing curves</LegalLink> for more details.
      </p>
      <p>
        Each seed group in Amami uses one curve, and accounts derived from that group keep the same
        curve. To restore the same seed phrase with another curve, import the seed phrase again and
        select the other curve; this creates a separate account group.
      </p>
    </LegalSection>

    <LegalSection title="Keep it safe">
      <p>
        A derivation path is not secret and cannot move funds on its own, but your seed phrase can.
        Never share the seed phrase, even with someone who asks for your derivation path.
      </p>
    </LegalSection>
  </LegalPage>
);
