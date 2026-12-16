import { type Operation } from "@amami/core";
import { cn } from "@amami/components";

import { Fragment } from "react";

import { OperationRecipient } from "./OperationRecipient";
import { OperationView } from "./OperationView";

export const BatchOperationList = ({
  operations,
  pkhDisplayLength,
}: {
  operations: Operation[];
  pkhDisplayLength?: number;
}) => (
  <div className="flex flex-col" data-testid="batch-operation-list">
    {operations.map((operation, index) => (
      // The list is static while the sign page is open.
      <Fragment key={index}>
        <div
          className={cn(
            "flex flex-col gap-1 py-3",
            index < operations.length - 1 && "border-be border-gray-800"
          )}
          data-testid="batch-operation"
        >
          <OperationView operation={operation} />
          <div className="flex items-center">
            <OperationRecipient
              operation={operation}
              pkhDisplayLength={pkhDisplayLength}
            />
          </div>
        </div>
      </Fragment>
    ))}
  </div>
);
