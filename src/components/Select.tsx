import { List, Popover } from "@amami/components";
import { useState } from "react";

import { ChevronDownIcon } from "../assets/icons";

type Option = { label: string; value: string };
export const Select = ({
  selected,
  options,
  onChange,
  testId = "select",
}: {
  selected: Option;
  options: Option[];
  onChange: (newValue: string) => void;
  testId?: string;
}) => {
  const [currentOption, setCurrentOption] = useState(selected);
  const [showOptions, setShowOptions] = useState(false);

  return (
    <Popover.Root
      className="inline-full"
      onOpenChange={({ open }) => setShowOptions(open)}
      open={showOptions}
      positioning={{ placement: "bottom-start" }}
    >
      <Popover.Trigger asChild>
        <button
          className="
            flex cursor-pointer items-center justify-between gap-2 rounded-sm
            border border-gray-500 bg-gray-800 p-[12px_15px_15px_15px]
            font-normal text-gray-300 transition-colors block-12 inline-full
            hover:border-gray-450
          "
          data-testid={`${testId}-input`}
          type="button"
        >
          <p className="truncate text-start text-sm">{currentOption.label}</p>
          <ChevronDownIcon className="mbs-0.5 shrink-0" />
        </button>
      </Popover.Trigger>
      {showOptions && (
        <Popover.Positioner>
          <Popover.Content className="
            rounded-lg border-gray-500 bg-gray-700 p-3.75
          ">
            <List.Root className="m-0 list-none" data-testid={`${testId}-options`}>
              {options.map(option => (
                <List.Item
                  className="
                    mbe-1.25 cursor-pointer rounded-sm bg-transparent p-2.75
                    text-gray-300
                    hover:bg-gray-500
                  "
                  key={option.value}
                  onClick={() => {
                    setShowOptions(false);
                    setCurrentOption(option);
                    onChange(option.value);
                  }}
                >
                  <p className="text-sm">{option.label}</p>
                </List.Item>
              ))}
            </List.Root>
          </Popover.Content>
        </Popover.Positioner>
      )}
    </Popover.Root>
  );
};
