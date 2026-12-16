import { Accordion } from "@amami/components";

import { FormLabel } from "../FormLabel";
import { JsonBlock } from "../AccountDrawer/JsonBlock";

export const JsonAccordion = ({
  label,
  value,
}: {
  label: string;
  value: unknown;
}) => (
  <div>
    <FormLabel size="sm">{label}</FormLabel>
    <Accordion.Root collapsible={true}>
      <Accordion.Item className="border-be border-gray-700" value="item-0">
        <Accordion.ItemTrigger className="
          group px-0 py-3
          focus-visible:outline-2 focus-visible:outline-green
        ">
          <div className="
            flex-1 text-start font-mono text-xs font-semibold
            tracking-[0.08em] text-gray-400 uppercase
            transition-colors
            group-hover:text-white
          ">
            JSON
          </div>
          <Accordion.ItemIndicator />
        </Accordion.ItemTrigger>
        <Accordion.ItemContent>
          <Accordion.ItemBody className="pbe-3">
            <JsonBlock
              className="border-s-2 border-gray-700 ps-3 text-gray-300"
              value={value}
            />
          </Accordion.ItemBody>
        </Accordion.ItemContent>
      </Accordion.Item>
    </Accordion.Root>
  </div>
);
