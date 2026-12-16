import { type ReactNode } from "react";

import { AppleIcon } from "../../../assets/icons/Apple";
import { DownloadIcon } from "../../../assets/icons/Download";
import { LinuxIcon } from "../../../assets/icons/Linux";
import { WindowsIcon } from "../../../assets/icons/Windows";
import { ButtonLink } from "../../web-ui";
import { type DownloadPlatform, type LatestReleaseDownloads } from "../downloads";
import { getDownloadGroups } from "./download-groups";

const PLATFORM_ICONS: Record<DownloadPlatform, ReactNode> = {
  linux: <LinuxIcon aria-hidden="true" className="block-5 inline-5" stroke="currentColor" />,
  macos: <AppleIcon aria-hidden="true" className="block-5 inline-5" stroke="currentColor" />,
  windows: <WindowsIcon aria-hidden="true" className="block-5 inline-5" stroke="currentColor" />,
};

export const DownloadsList = ({ links }: { links: LatestReleaseDownloads }) => (
  <div className="flex flex-col gap-4">
    {getDownloadGroups(links).map(group => (
      <section className="rounded-xl border border-gray-700 bg-black/40 p-5" key={group.id}>
        <div className="flex items-center gap-3">
          <div className="
            flex shrink-0 items-center justify-center rounded-lg bg-gray-800
            text-gray-300 block-10 inline-10
          ">
            {PLATFORM_ICONS[group.id]}
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">{group.title}</h2>
            <p className="text-xs text-gray-400">{group.description}</p>
          </div>
        </div>

        <ul className="mbs-5 flex flex-col gap-3">
          {group.packages.map(download => (
            <li
              className="
                flex flex-col gap-3 rounded-lg border border-gray-800 p-4
                sm:flex-row sm:items-center sm:justify-between
              "
              key={download.key}
            >
              <div className="min-inline-0">
                <p className="text-sm font-medium text-white">{download.label}</p>
                <p className="mbs-1 text-xs text-gray-400">{download.description}</p>
                <p className="
                  mbs-1 font-mono text-[11px] break-all text-gray-450
                ">
                  {download.fileName}
                </p>
              </div>
              <ButtonLink
                aria-label={`Download ${download.label}`}
                className="shrink-0"
                href={download.href}
                leftIcon={
                  <DownloadIcon
                    aria-hidden="true"
                    className="block-4 inline-4"
                    stroke="currentColor"
                  />
                }
                size="sm"
                variant="primary"
              >
                Download
              </ButtonLink>
            </li>
          ))}
        </ul>
      </section>
    ))}
  </div>
);
