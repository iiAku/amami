import { CONTACT_EMAIL, MIT_LICENSE_URL } from "./constants";
import { LegalLink, LegalList, LegalPage, LegalSection } from "./legal-components";

export const TermsView = () => (
  <LegalPage
    subtitle="These Terms govern your use of the Amami desktop application."
    title="Terms of Service"
  >
    <LegalSection title="Acceptance of these Terms">
      <p>
        By downloading, installing, or using Amami (the &quot;App&quot;), you agree to these Terms
        of Service (the &quot;Terms&quot;). If you do not agree, do not use the App.
      </p>
      <p>
        These Terms apply to the App only. They do not apply to third-party websites, dApps,
        tokens, or services you access through the App.
      </p>
    </LegalSection>

    <LegalSection title="About Amami">
      <p>
        Amami is a free, open-source, self-custodial wallet for the Tezos blockchain, maintained
        as a personal project by melon-dog. The App does not hold, custody, control, or transfer
        your funds. It is not a bank, exchange, broker, payment processor, or financial adviser,
        and it does not provide financial, investment, legal, or tax advice.
      </p>
      <p>
        You remain in control of your keys and your transactions. The App is a tool that helps you
        interact with the Tezos network; it does not act on your behalf.
      </p>
    </LegalSection>

    <LegalSection title="Open-source license">
      <p>
        The App&apos;s source code is available under the{" "}
        <LegalLink href={MIT_LICENSE_URL}>MIT License</LegalLink>. These Terms do not limit,
        restrict, or replace the rights granted to you under the MIT License. If there is a
        conflict between these Terms and the MIT License regarding the source code, the MIT
        License controls.
      </p>
    </LegalSection>

    <LegalSection title="Your responsibilities">
      <LegalList
        items={[
          "You are responsible for your device, password, secret keys, recovery phrase, and backups.",
          "Keep your recovery phrase offline and secure. If you lose it, you may permanently lose access to your funds; we cannot recover it.",
          "Review every transaction, address, amount, fee, and network before signing. Blockchain transactions are irreversible.",
          "Use the App only if you are legally able to do so and are not subject to sanctions or similar restrictions.",
          "Comply with applicable laws and pay any taxes that apply to you.",
          "Do not use the App to violate the rights of others or any applicable law.",
        ]}
      />
    </LegalSection>

    <LegalSection title="Risks">
      <p>
        Blockchain transactions are irreversible. Smart contracts, tokens, dApps, RPC nodes,
        indexers, and other third-party services may be buggy, unavailable, or malicious.
        Cryptocurrency values can change rapidly, and you may lose funds. You use the App at your
        own risk.
      </p>
    </LegalSection>

    <LegalSection title="Third-party services">
      <p>
        The App can connect to third-party RPC nodes, indexers, IPFS gateways, dApps,
        octez.connect relays, and external links. We do not control those services and are
        not responsible for their content, security, availability, or data practices. Their terms
        and privacy policies apply.
      </p>
    </LegalSection>

    <LegalSection title="No warranty">
      <p>
        To the maximum extent permitted by law, the App is provided &quot;as is&quot; and &quot;as
        available&quot;, without warranties of any kind, express or implied, including
        merchantability, fitness for a particular purpose, non-infringement, security, or
        availability. The MIT License also contains a warranty disclaimer that applies to the
        source code.
      </p>
    </LegalSection>

    <LegalSection title="Limitation of liability">
      <p>
        To the maximum extent permitted by law, the maintainer will not be liable for indirect,
        incidental, special, consequential, or punitive damages, or for loss of funds, keys, data,
        profits, or goodwill, arising out of or related to the App or these Terms, even if advised
        of the possibility. Because the App is provided free of charge, this limitation applies to
        the fullest extent permitted by law.
      </p>
    </LegalSection>

    <LegalSection title="Indemnity">
      <p>
        You agree to indemnify and hold harmless the maintainer from claims, damages, liabilities,
        and expenses arising from your use of the App, your violation of these Terms, or your
        violation of any law or third-party right.
      </p>
    </LegalSection>

    <LegalSection title="Changes">
      <p>
        We may update these Terms from time to time. The &quot;Last updated&quot; date at the top
        of this page shows the latest version. Continued use of the App after changes means you
        accept the updated Terms. If you do not agree, stop using the App.
      </p>
      <p>
        If any provision of these Terms is unenforceable, the remaining provisions remain in
        effect. These Terms are the entire agreement between you and the maintainer regarding the
        App, except for the MIT License.
      </p>
    </LegalSection>

    <LegalSection title="Governing law">
      <p>
        These Terms are governed by the laws of the country in which the maintainer resides,
        without regard to conflict-of-law rules. Nothing in these Terms limits any mandatory
        rights you may have under the laws of your country of residence.
      </p>
    </LegalSection>

    <LegalSection title="Contact">
      <p>
        Questions about these Terms? Contact{" "}
        <LegalLink href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</LegalLink>.
      </p>
    </LegalSection>
  </LegalPage>
);
