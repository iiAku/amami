import { version as appVersion } from "../../../package.json";

export const RELEASE_VERSION = appVersion;
export const RELEASE_TAG = `v${RELEASE_VERSION}`;

const RELEASE_DOWNLOAD_BASE =
  `https://github.com/melon-dog/amami/releases/download/${RELEASE_TAG}`;

export const RELEASE_URLS = {
  linuxDeb: `${RELEASE_DOWNLOAD_BASE}/amami_${RELEASE_VERSION}_amd64.deb`,
  linuxRpm: `${RELEASE_DOWNLOAD_BASE}/amami-${RELEASE_VERSION}.x86_64.rpm`,
  macosArm64: `${RELEASE_DOWNLOAD_BASE}/Amami-${RELEASE_VERSION}-arm64.dmg`,
  macosX64: `${RELEASE_DOWNLOAD_BASE}/Amami-${RELEASE_VERSION}.dmg`,
  windows: `${RELEASE_DOWNLOAD_BASE}/Amami.Setup.${RELEASE_VERSION}.exe`,
} as const;
