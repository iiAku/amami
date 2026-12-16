import { type ReactNode } from "react";

import { AppleIcon } from "../../assets/icons/Apple";
import { DownloadIcon } from "../../assets/icons/Download";
import { LinuxIcon } from "../../assets/icons/Linux";
import { WindowsIcon } from "../../assets/icons/Windows";
import { Button, ButtonLink, Capsule, cn } from "../web-ui";
import {
  type DownloadAssetKey,
  type DownloadPlatform,
  type LatestReleaseDownloads,
  type MacArchitecture,
} from "./downloads";
import { useDetectedPlatform } from "./useDetectedPlatform";
import { useLatestReleaseDownloads } from "./useLatestReleaseDownloads";

type PlatformCard = {
  description: string;
  icon: ReactNode;
  id: DownloadPlatform;
  primaryHref: string | null;
  primaryLabel: string;
  secondary?: {
    href: string | null;
    label: string;
  };
  title: string;
};

const getDownloadHref = (
  links: LatestReleaseDownloads | null,
  key: DownloadAssetKey
) => links?.[key] ?? null;

const getPlatformCards = (
  macArchitecture: MacArchitecture | null,
  links: LatestReleaseDownloads | null
): PlatformCard[] => {
  const macPrefersIntel = macArchitecture === "x64";

  return [
    {
      description: "Windows 10 or 11 · 64-bit installer",
      icon: <WindowsIcon className="block-5 inline-5" stroke="currentColor" />,
      id: "windows",
      primaryHref: getDownloadHref(links, "windows"),
      primaryLabel: "Download for Windows",
      title: "Windows",
    },
    {
      description: "macOS disk image",
      icon: <AppleIcon className="block-5 inline-5" stroke="currentColor" />,
      id: "macos",
      primaryHref: getDownloadHref(links, macPrefersIntel ? "macosX64" : "macosArm64"),
      primaryLabel: "Download for macOS",
      secondary: {
        href: getDownloadHref(links, macPrefersIntel ? "macosArm64" : "macosX64"),
        label: macPrefersIntel ? "Apple Silicon" : "Intel Mac",
      },
      title: "macOS",
    },
    {
      description: "Debian, Ubuntu, Fedora · .deb and .rpm",
      icon: <LinuxIcon className="block-5 inline-5" stroke="currentColor" />,
      id: "linux",
      primaryHref: getDownloadHref(links, "linuxDeb"),
      primaryLabel: "Download for Linux",
      secondary: {
        href: getDownloadHref(links, "linuxRpm"),
        label: "RPM package",
      },
      title: "Linux",
    },
  ];
};

const DETECTED_PLATFORM_INDEX = 1;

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
  const { links, reload, status } = useLatestReleaseDownloads();
  const isLoading = status === "loading";
  const cards = withDetectedPlatformInMiddle(
    getPlatformCards(macArchitecture, links),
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
          {isLoading
            ? "Loading latest release…"
            : status === "error"
            ? "Latest release unavailable"
            : "Latest release · Direct download"}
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
            <div
              className={cn(
                "flex flex-col rounded-lg border bg-gray-900 p-5",
                isDetected ? "border-green/50" : "border-gray-800"
              )}
              key={platform.id}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      `
                        grid shrink-0 place-items-center rounded-full block-10
                        inline-10
                      `,
                      isDetected
                        ? "bg-green/10 text-green-light"
                        : "bg-gray-700 text-gray-300"
                    )}
                  >
                    {platform.icon}
                  </span>
                  <h3 className="text-base font-semibold text-white">{platform.title}</h3>
                </div>
                {isDetected && (
                  <Capsule className="
                    shrink-0 rounded-md border border-green/40 bg-green/10 px-2
                    py-0.5 text-green-light
                  ">
                    Your system
                  </Capsule>
                )}
              </div>

              <p className="mbs-3 flex-1 text-sm/6 text-gray-400">{platform.description}</p>

              {platform.primaryHref ? (
                <ButtonLink
                  className="mbs-4 inline-full"
                  href={platform.primaryHref}
                  leftIcon={downloadIcon}
                  size="lg"
                  variant={isDetected ? "primary" : "secondary"}
                >
                  {platform.primaryLabel}
                </ButtonLink>
              ) : (
                <Button
                  className="mbs-4 inline-full"
                  disabled
                  leftIcon={downloadIcon}
                  size="lg"
                  variant={isDetected ? "primary" : "secondary"}
                >
                  {platform.primaryLabel}
                </Button>
              )}

              <div className="
                mbs-3 flex items-center justify-center text-xs block-4
              ">
                {platform.secondary?.href && (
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
          );
        })}
      </div>

      {status === "error" && (
        <div className="
          mbs-4 flex flex-wrap items-center justify-between gap-3 rounded-lg
          border border-orange/40 bg-orange/10 px-4 py-3 text-xs
          text-orange-light
        ">
          <p>Could not load the latest release. Check your connection and try again.</p>
          <Button onClick={reload} size="sm" variant="secondary">
            Retry
          </Button>
        </div>
      )}
    </section>
  );
};
