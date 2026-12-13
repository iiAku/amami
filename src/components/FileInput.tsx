import { type ComponentProps } from "react";
import { Input } from "@amami/components";

/** Native file input whose selector is styled as a button. */
export const FileInput = ({ className, ...props }: ComponentProps<typeof Input>) => (
  <Input
    className={`
      p-0.5 text-sm text-gray-400
      file:me-3 file:cursor-pointer file:rounded-md file:border
      file:border-gray-500 file:bg-transparent file:px-4 file:py-2
      file:text-sm file:font-semibold file:text-gray-200
      hover:file:bg-gray-800
      ${className ?? ""}
    `}
    variant="unstyled"
    {...props}
  />
);
