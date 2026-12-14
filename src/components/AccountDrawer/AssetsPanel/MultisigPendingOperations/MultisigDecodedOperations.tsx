import { type MultisigAccount } from "@amami/core";
import { UnrecognizedMichelsonError, parseRawMichelson } from "@amami/multisig";
import { Accordion } from "@amami/components";

import { MultisigDecodedOperation } from "./MultisigDecodedOperation";
import { JsonBlock } from "../../JsonBlock";

type ParsedOperations =
  | { status: "success"; operations: ReturnType<typeof parseRawMichelson> }
  | { status: "unrecognized" }
  | { status: "error"; message: string };

const parseOperations = (rawMichelson: string, sender: MultisigAccount): ParsedOperations => {
  try {
    return { status: "success", operations: parseRawMichelson(rawMichelson, sender) };
  } catch (err: any) {
    if (err instanceof UnrecognizedMichelsonError) {
      return { status: "unrecognized" };
    }

    return { status: "error", message: err.message };
  }
};

export const MultisigDecodedOperations = ({
  rawMichelson,
  sender,
}: {
  rawMichelson: string;
  sender: MultisigAccount;
}) => {
  const parsed = parseOperations(rawMichelson, sender);

  if (parsed.status === "unrecognized") {
    return <UnrecognizedOperation rawMichelson={rawMichelson} />;
  }

  if (parsed.status === "error") {
    return (
      <div className="rounded-md bg-orange/10 p-3 text-sm text-orange-light">
        Invalid michelson code: {parsed.message}
      </div>
    );
  }

  const { operations } = parsed;

  return (
    <div className="flex flex-col">
      {operations.map((operation, i) => (
        // it is safe to use index here because the array is static
        <div
          className={i < operations.length - 1 ? "border-be border-gray-800 pbe-3" : undefined}
          key={i}
        >
          <MultisigDecodedOperation operation={operation} />
        </div>
      ))}
    </div>
  );
};

const UnrecognizedOperation = ({ rawMichelson }: { rawMichelson: string }) => (
  <Accordion.Root collapsible>
    <Accordion.Item className="border-be border-gray-700" value="item-0">
      <Accordion.ItemTrigger className="
        group px-0 py-3
        focus-visible:outline-2 focus-visible:outline-green
      ">
        <h2 className="
          flex-1 text-start text-xs font-semibold tracking-[0.08em] text-gray-400
          uppercase transition-colors
          group-hover:text-white
        ">
          Unrecognized operation
        </h2>
        <Accordion.ItemIndicator />
      </Accordion.ItemTrigger>
      <Accordion.ItemContent>
        <Accordion.ItemBody className="pbe-3">
          <JsonBlock
            className="
              overflow-y-auto border-s-2 border-gray-700 ps-3 text-gray-300
              max-block-100
            "
            space={1}
            value={JSON.parse(rawMichelson)}
          />
        </Accordion.ItemBody>
      </Accordion.ItemContent>
    </Accordion.Item>
  </Accordion.Root>
);
