import { CONTACT_EMAIL } from "./constants";
import { LegalLink, LegalList, LegalPage, LegalSection } from "./legal-components";

export const PrivacyView = () => (
  <LegalPage
    subtitle="This Privacy Policy explains how the Amami desktop application handles information."
    title="Privacy Policy"
  >
    <LegalSection title="Scope and controller">
      <p>
        This Privacy Policy applies to the Amami desktop application (the &quot;App&quot;) only. It
        does not apply to third-party websites, dApps, or services you access through the App. The
        controller for the limited processing described here is the Amami project (melon-dog).
        Contact:{" "}
        <LegalLink href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</LegalLink>.
      </p>
    </LegalSection>

    <LegalSection title="Summary">
      <p>
        Amami is self-custodial and local-first. We do not operate user accounts, analytics,
        telemetry, advertising, or tracking. Wallet secrets are encrypted on your device and are
        never sent to us.
      </p>
      <p>
        The App does make network requests to public blockchain services so it can display
        balances, tokens, NFTs, and operations and submit transactions. Those services receive
        data directly from your device, as described below.
      </p>
    </LegalSection>

    <LegalSection title="Data stored on your device">
      <p>
        The App stores encrypted wallet secrets, account data, preferences, cached blockchain
        data, and error logs on your device. It does not send them to us. You can delete this data
        by removing accounts or uninstalling the App. Backups you create are files you control.
      </p>
    </LegalSection>

    <LegalSection title="Network requests and third-party services">
      <p>
        To provide its functionality, the App contacts third-party services. These requests may
        include your IP address, wallet addresses, contract addresses, token IDs, transaction
        data, and the content of your queries. The main categories are:
      </p>
      <LegalList
        items={[
          "Tezos RPC nodes and TzKT indexers used to read balances, operations, and chain data. These are either the default endpoints or custom networks you configure.",
          "The Baking Bad baker registry (api.baking-bad.org) used to read the public delegation fee and minimum delegation of your baker. The request includes the baker's public address, not your wallet address.",
          "IPFS gateways (such as ipfs.fileship.xyz) and objkt services (data.objkt.com and avatar.objkt.com) used for NFT metadata and images.",
          "WalletConnect/Reown relay and Beacon network when you connect a dApp. The dApp and the relay receive your wallet address and session data.",
          "GitHub Releases for update checks and downloads. GitHub receives your IP address and update metadata.",
          "Ledger devices over local USB. This communication stays on your device and does not use the network.",
        ]}
      />
      <p>
        We do not receive the data those services receive. Each service has its own privacy policy
        and terms, which apply to its processing. The App does not request Google Fonts; its fonts
        are bundled with the App.
      </p>
      <p>
        Links to external services, such as the &quot;Buy Tez&quot; link, open in your browser.
        Their privacy policies apply.
      </p>
    </LegalSection>

    <LegalSection title="Blockchain data">
      <p>
        The Tezos blockchain is public. Addresses, balances, and transactions are public and may
        be permanently recorded. We cannot delete or alter blockchain data.
      </p>
    </LegalSection>

    <LegalSection title="No tracking or sale">
      <p>
        We do not use analytics, advertising, tracking pixels, or cookies in the App. We do not
        sell personal data. The App does not create user accounts.
      </p>
    </LegalSection>

    <LegalSection title="Legal bases and your rights">
      <p>
        To the extent the maintainer processes personal data (for example, if you contact support),
        we do so to respond to you and operate the project. Where data protection law applies, you
        may have rights to access, correct, delete, restrict, or object to that processing. Contact
        us to exercise them. You may also complain to your local supervisory authority.
      </p>
      <p>
        Because we do not hold your wallet data, we may not be able to identify you or retrieve
        information about your local App usage.
      </p>
    </LegalSection>

    <LegalSection title="Retention">
      <p>
        Local data remains on your device until you delete it. Support emails are retained for as
        long as needed to respond and for reasonable record-keeping. Third-party services retain
        data under their own policies.
      </p>
    </LegalSection>

    <LegalSection title="Security">
      <p>
        Wallet secrets are encrypted at rest and transactions are signed locally. No system is
        completely secure. Protect your device, password, and recovery phrase. We cannot recover
        lost keys or reverse blockchain transactions.
      </p>
    </LegalSection>

    <LegalSection title="Children">
      <p>
        The App is not directed to children under 16, or the minimum age required in your
        jurisdiction. Do not use the App if you are under that age.
      </p>
    </LegalSection>

    <LegalSection title="International transfers">
      <p>
        Third-party services may process data in countries other than yours. Their privacy
        policies govern those transfers.
      </p>
    </LegalSection>

    <LegalSection title="Changes">
      <p>
        We may update this Privacy Policy from time to time. The &quot;Last updated&quot; date at
        the top of this page shows the latest version. Continued use of the App after changes
        means you accept the updated Policy.
      </p>
    </LegalSection>

    <LegalSection title="Contact">
      <p>
        Questions about this Privacy Policy? Contact{" "}
        <LegalLink href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</LegalLink>.
      </p>
    </LegalSection>
  </LegalPage>
);
