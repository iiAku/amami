import { type TzktCombinedOperation } from "@amami/tzkt";
import { Separator } from "@amami/components";

import { OperationTile } from "./OperationTile";

type OperationRowsMode = "page" | "drawer";

const ROW_CLASSES = {
  page: "py-5 min-block-22.5",
  drawer: "min-block-22.5",
} satisfies Record<OperationRowsMode, string>;

const SEPARATOR_CLASSES = {
  page: "mbs-5",
  drawer: "my-5",
} satisfies Record<OperationRowsMode, string>;

export const OperationRows = ({
  mode,
  operations,
}: {
  mode: OperationRowsMode;
  operations: TzktCombinedOperation[];
}) => (
  <>
    {operations.map((operation, index) => {
      const isLast = index === operations.length - 1;

      return (
        <div
          className={mode === "page" && isLast ? "mbe-2.5" : undefined}
          data-testid={`operation-row-${operation.id}`}
          key={operation.id}
        >
          <div className={ROW_CLASSES[mode]}>
            <OperationTile operation={operation} />
            {!isLast && <Separator className={SEPARATOR_CLASSES[mode]} />}
          </div>
        </div>
      );
    })}
  </>
);
