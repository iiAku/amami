import {
  APP_VERSION,
  DOWNLOAD_REQUESTS,
  type DownloadAssetKey,
  type DownloadPlatform,
  type LatestReleaseDownloads,
  getReleaseAssetName,
} from "../downloads";

export type DownloadPackage = {
  description: string;
  fileName: string;
  href: string;
  key: DownloadAssetKey;
  label: string;
};

export type DownloadGroup = {
  description: string;
  id: DownloadPlatform;
  packages: DownloadPackage[];
  title: string;
};

const buildPackage = (
  links: LatestReleaseDownloads,
  key: DownloadAssetKey,
  label: string,
  description: string
): DownloadPackage => ({
  description,
  fileName: getReleaseAssetName(DOWNLOAD_REQUESTS[key], APP_VERSION),
  href: links[key],
  key,
  label,
});

export const getDownloadGroups = (links: LatestReleaseDownloads): DownloadGroup[] => [
  {
    description: "Windows 10 or 11 · 64-bit",
    id: "windows",
    packages: [buildPackage(links, "windows", "Windows installer", "64-bit setup executable")],
    title: "Windows",
  },
  {
    description: "macOS disk image",
    id: "macos",
    packages: [
      buildPackage(links, "macosArm64", "Apple Silicon", "arm64 · .dmg disk image"),
      buildPackage(links, "macosX64", "Intel Mac", "x64 · .dmg disk image"),
    ],
    title: "macOS",
  },
  {
    description: "Debian, Ubuntu and Fedora",
    id: "linux",
    packages: [
      buildPackage(links, "linuxDeb", "Debian / Ubuntu", "amd64 · .deb package"),
      buildPackage(links, "linuxRpm", "Fedora / RHEL", "x86_64 · .rpm package"),
    ],
    title: "Linux",
  },
];
