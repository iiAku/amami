import { LegalList, LegalPage, LegalSection } from "../legal/legal-components";

export const CurveView = () => (
  <LegalPage
    showLastUpdated={false}
    subtitle="What signing curves are, how they map to Tezos addresses, and why the curve matters when restoring an account."
    title="Signing curves"
  >
    <LegalSection title="What is a signing curve?">
      <p>
        A signing curve is the elliptic curve used to generate a key pair and sign Tezos operations.
        A seed phrase and a derivation path select a key, and the curve determines how that key is
        derived and which type of Tezos address it produces.
      </p>
      <p>
        The same seed phrase and derivation path produce different accounts when a different curve
        is used. The curve is part of the account identity, not a display option.
      </p>
    </LegalSection>

    <LegalSection title="Supported curves">
      <LegalList
        items={[
          <>
            <strong>Ed25519</strong>: produces <code>tz1</code> addresses. It is Amami&apos;s
            default and the most widely supported curve across Tezos wallets and tools.
          </>,
          <>
            <strong>Secp256k1</strong>: produces <code>tz2</code> addresses. It uses ECDSA on the
            same curve used by Bitcoin and Ethereum.
          </>,
          <>
            <strong>P-256</strong>: produces <code>tz3</code> addresses. It uses ECDSA on the
            NIST P-256 curve, also known as secp256r1.
          </>,
        ]}
      />
    </LegalSection>

    <LegalSection title="Security">
      <p>
        All three curves provide comparable classical security, around 128 bits. None is more
        secure than the others in practice; Ed25519 is recommended by default for compatibility,
        not because the other curves are weaker. Like other elliptic-curve schemes currently used
        by Tezos, all three are not resistant to quantum computers.
      </p>
    </LegalSection>

    <LegalSection title="Restoring an account">
      <p>
        To recover an account, use the same seed phrase, derivation path and curve that were used
        when the account was created. Each seed group in Amami uses one curve, and accounts derived
        from that group keep the same curve.
      </p>
      <p>
        To use the same seed phrase with another curve, import the seed phrase again and select the
        other curve; Amami creates a separate account group. When connecting a Ledger device, select
        the same curve and a hardened derivation path supported by the Ledger Tezos app.
      </p>
    </LegalSection>
  </LegalPage>
);
