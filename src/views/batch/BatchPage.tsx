import { useBatches } from "@amami/state";
import { Button } from "@amami/components";

import { BatchView } from "./BatchView";
import { ExternalLinkIcon } from "../../assets/icons";
import { CSVFileUploader } from "../../components/CSVFileUploader";
import { ExternalLink } from "../../components/ExternalLink";
import { NoItems } from "../../components/NoItems";
import { CSV_SPECS_URL } from "../specs/constants";

const FilterController = ({ batchPending }: { batchPending: number }) => (
  // 11px margins keep this 36px-tall row ending at 58px from the page top,
  // matching the 16 + 26 + 16 filter row of the other views, and center its
  // text at the same 19px Y as "Filter by Account".
  <div className="my-2.75 flex items-center">
    <h2
      className={`flex-1 text-sm font-semibold ${
        batchPending > 0 ? "text-orange-light" : "text-gray-450"
      }`}
    >
      {batchPending} Pending
    </h2>
    <CSVFileUploader />
    <ExternalLink className="ms-2" href={CSV_SPECS_URL}>
      <Button className="pe-0" variant="CTAWithIcon">
        <p className="me-1 text-sm">See file specs</p>
        <ExternalLinkIcon stroke="currentcolor" />
      </Button>
    </ExternalLink>
  </div>
);

export const BatchPage = () => {
  const batches = useBatches();

  return (
    <div className="flex flex-col block-full">
      <FilterController batchPending={batches.length} />
      <div className="flex-1 overflow-y-auto pe-6 min-block-0">
        {batches.length > 0 ? (
          batches.map(operations => (
            <BatchView key={operations.sender.address.pkh} operations={operations} />
          ))
        ) : (
          <NoItems
            description="There are no batch transactions to show..."
            size="lg"
            title="No batches to show"
          />
        )}
      </div>
    </div>
  );
};
