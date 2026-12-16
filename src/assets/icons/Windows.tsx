import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

const WINDOWS_PANES_PATH =
  "M29.484 0a.5.5 0 0 0-.05.004l-15 2A.5.5 0 0 0 14 2.5v11a.5.5 0 0 0 .5.5h15a.5.5 0 0 0 .5-.5V.5a.5.5 0 0 0-.516-.5z M14.5 16a.5.5 0 0 0-.5.5v10.807a.5.5 0 0 0 .428.494l15 2.194A.5.5 0 0 0 30 29.5v-13a.5.5 0 0 0-.5-.5h-15z M.5 16a.5.5 0 0 0-.5.5v8a.5.5 0 0 0 .41.492l11 2A.5.5 0 0 0 12 26.5v-10a.5.5 0 0 0-.5-.5H.5z M11.484 3a.5.5 0 0 0-.074.008l-11 2A.5.5 0 0 0 0 5.5v8a.5.5 0 0 0 .5.5h11a.5.5 0 0 0 .5-.5v-10a.5.5 0 0 0-.516-.5z";

export const WindowsIcon = (props: IconProps) => (
  <IconBase
    fill="none"
    stroke="var(--color-gray-450)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.44"
    viewBox="-3 -3 36 36"
    {...props}
  >
    <path d={WINDOWS_PANES_PATH} />
  </IconBase>
);
