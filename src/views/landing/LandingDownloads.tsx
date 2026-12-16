import { type ReactNode } from "react";

import { AppleIcon } from "../../assets/icons/Apple";
import { DownloadIcon } from "../../assets/icons/Download";
import { LinuxIcon } from "../../assets/icons/Linux";
import { WindowsIcon } from "../../assets/icons/Windows";
import { ButtonLink, Capsule } from "../web-ui";
import {
  type DownloadPlatform,
  type LatestReleaseDownloads,
  type MacArchitecture,
  getLatestReleaseDownloads,
} from "./downloads";
import { LandingCard, LandingCardHeader } from "./LandingCard";
import { useDetectedPlatform } from "./useDetectedPlatform";

type PlatformCard = {
  description: string;
  icon: ReactNode;
  id: DownloadPlatform;
  primaryHref: string;
  primaryLabel: string;
  secondary?: {
    href: string;
    label: string;
  };
  title: string;
};

const getPlatformCards = (
  macArchitecture: MacArchitecture | null,
  links: LatestReleaseDownloads
): PlatformCard[] => {
  const macPrefersIntel = macArchitecture === "x64";

  return [
    {
      description: "Windows 10 or 11 · 64-bit installer",
      icon: <WindowsIcon aria-hidden="true" className="block-6 inline-6" stroke="currentColor" />,
      id: "windows",
      primaryHref: links.windows,
      primaryLabel: "Download for Windows",
      title: "Windows",
    },
    {
      description: "macOS disk image",
      icon: <AppleIcon aria-hidden="true" className="block-6 inline-6" stroke="currentColor" />,
      id: "macos",
      primaryHref: macPrefersIntel ? links.macosX64 : links.macosArm64,
      primaryLabel: "Download for macOS",
      secondary: {
        href: macPrefersIntel ? links.macosArm64 : links.macosX64,
        label: macPrefersIntel ? "Apple Silicon" : "Intel Mac",
      },
      title: "macOS",
    },
    {
      description: "Debian, Ubuntu, Fedora · .deb and .rpm",
      icon: <LinuxIcon aria-hidden="true" className="block-6 inline-6" stroke="currentColor" />,
      id: "linux",
      primaryHref: links.linuxDeb,
      primaryLabel: "Download for Linux",
      secondary: {
        href: links.linuxRpm,
        label: "RPM package",
      },
      title: "Linux",
    },
  ];
};

const DETECTED_PLATFORM_INDEX = 1;
const LATEST_RELEASE_DOWNLOADS = getLatestReleaseDownloads();

const withDetectedPlatformInMiddle = (
  cards: PlatformCard[],
  detectedPlatform: DownloadPlatform | null
): PlatformCard[] => {
  if (!detectedPlatform) {
    return cards;
  }

  const detectedIndex = cards.findIndex(({ id }) => id === detectedPlatform);

  if (detectedIndex === -1 || detectedIndex === DETECTED_PLATFORM_INDEX) {
    return cards;
  }

  const reordered = [...cards];
  const [detectedCard] = reordered.splice(detectedIndex, 1);

  reordered.splice(DETECTED_PLATFORM_INDEX, 0, detectedCard);

  return reordered;
};

export const LandingDownloads = () => {
  const { macArchitecture, os } = useDetectedPlatform();
  const cards = withDetectedPlatformInMiddle(
    getPlatformCards(macArchitecture, LATEST_RELEASE_DOWNLOADS),
    os
  );

  return (
    <section aria-labelledby="download-heading" id="download" className="mbs-16">
      <div className="mbe-6 flex items-baseline justify-between gap-4">
        <h2 className="text-xl font-semibold" id="download-heading">
          Download Amami
        </h2>
        <p className="
          hidden font-standard text-xs text-gray-450
          sm:block
        ">
          Latest release · Direct download
        </p>
      </div>

      <div className="
        grid grid-cols-1 gap-4
        md:grid-cols-3
      ">
        {cards.map(platform => {
          const isDetected = os === platform.id;
          const downloadIcon = (
            <DownloadIcon className="block-4 inline-4" stroke="currentColor" />
          );

          return (
            <LandingCard
              as="article"
              className="flex flex-col"
              highlighted={isDetected}
              key={platform.id}
            >
              <LandingCardHeader
                action={
                  isDetected ? (
                    <Capsule className="
                      shrink-0 rounded-md border border-green/40 bg-green/10
                      px-2 py-0.5 text-green-light
                    ">
                      Your system
                    </Capsule>
                  ) : undefined
                }
                icon={platform.icon}
                iconTone={isDetected ? "accent" : "neutral"}
                subtitle={platform.description}
                title={platform.title}
              />

              <div className="mbs-6 flex flex-1 flex-col justify-end">
                <ButtonLink
                  className="inline-full"
                  href={platform.primaryHref}
                  leftIcon={downloadIcon}
                  size="lg"
                  variant={isDetected ? "primary" : "secondary"}
                >
                  {platform.primaryLabel}
                </ButtonLink>

                <div className="
                  mbs-3 flex items-center justify-center text-xs block-4
                ">
                  {platform.secondary && (
                    <a
                      className="
                        text-green underline underline-offset-2
                        hover:text-green-light
                      "
                      href={platform.secondary.href}
                    >
                      {platform.secondary.label}
                    </a>
                  )}
                </div>
              </div>
            </LandingCard>
          );
        })}
      </div>
    </section>
  );
};
