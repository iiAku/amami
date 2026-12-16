import { type PropsWithChildren, type ReactNode } from "react";

import { ArrowLeftIcon } from "../../assets/icons/ArrowLeft";
import { MAKI_BRAND_COLOR, MakiIcon } from "../../assets/icons/Maki";
import { usePageTitle } from "../../hooks/usePageTitle";
import { ButtonLink, MAINNET_GRADIENT, Separator } from "../web-ui";
import { FONT_LICENSE_URL, LEGAL_LAST_UPDATED, MIT_LICENSE_URL } from "./constants";

export const LegalLink = ({ children, href }: PropsWithChildren<{ href: string }>) => {
  const isExternal = /^https?:/.test(href);

  return (
    <a
      className="
        text-green underline underline-offset-2
        hover:text-green-light
      "
      href={href}
      rel={isExternal ? "noopener noreferrer" : undefined}
      target={isExternal ? "_blank" : undefined}
    >
      {children}
    </a>
  );
};

export const LegalSection = ({ children, title }: PropsWithChildren<{ title: string }>) => (
  <section>
    <h2 className="mbe-3 text-lg font-semibold text-white">{title}</h2>
    <div className="space-y-3">{children}</div>
  </section>
);

export const LegalList = ({ items }: { items: ReactNode[] }) => (
  <ul className="list-disc space-y-1 ps-5">
    {items.map((item, index) => (
      <li key={index}>{item}</li>
    ))}
  </ul>
);

export const CodeSample = ({ children }: PropsWithChildren) => (
  <pre className="
    overflow-x-auto rounded-lg border border-gray-700 bg-gray-900 p-4 font-mono
    text-xs/5
  ">
    <code>{children}</code>
  </pre>
);

export const LegalPage = ({
  children,
  showLastUpdated = true,
  subtitle,
  title,
}: PropsWithChildren<{ subtitle: string; title: string; showLastUpdated?: boolean }>) => {
  usePageTitle(`${title} — Amami`);

  return (
    <main
      className="bg-black p-6 min-block-screen"
      style={{ background: MAINNET_GRADIENT }}
    >
      <div className="mx-auto max-inline-208">
        <ButtonLink
          className="mbe-6"
          href="/"
          leftIcon={<ArrowLeftIcon className="block-4 inline-4" stroke="currentColor" />}
          size="sm"
          variant="ghost"
        >
          Back to Amami
        </ButtonLink>

        <article className="
          rounded-lg border border-gray-700 bg-gray-900 p-6
          sm:p-10
        ">
          <MakiIcon
            aria-hidden="true"
            className="block-12 inline-12"
            fishColor={MAKI_BRAND_COLOR}
          />
          <h1 className="mbs-6 text-3xl font-semibold">{title}</h1>
          <p className="mbs-3 text-sm text-gray-400">{subtitle}</p>
          {showLastUpdated && (
            <p className="mbs-2 text-xs text-gray-450">Last updated: {LEGAL_LAST_UPDATED}</p>
          )}
          <Separator className="mbs-6 mbe-8" />

          <div className="space-y-8 text-sm/6 text-gray-300">{children}</div>

          <footer className="
            mbs-10 border-bs border-gray-700 pbs-6 text-xs text-gray-450
          ">
            <p>
              Amami is open source under the{" "}
              <LegalLink href={MIT_LICENSE_URL}>MIT License</LegalLink>. Inter is self-hosted
              under the{" "}
              <LegalLink href={FONT_LICENSE_URL}>SIL Open Font License 1.1</LegalLink>.
            </p>
          </footer>
        </article>
      </div>
    </main>
  );
};
