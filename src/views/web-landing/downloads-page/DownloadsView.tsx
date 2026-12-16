import { APP_VERSION, getLatestReleaseDownloads } from "../downloads";
import { LegalPage } from "../../legal/legal-components";
import { DownloadsList } from "./DownloadsList";

export const DownloadsView = () => (
  <LegalPage
    showLastUpdated={false}
    subtitle={`Direct download packages for Amami v${APP_VERSION}.`}
    title="Downloads"
  >
    <DownloadsList links={getLatestReleaseDownloads()} />
  </LegalPage>
);
