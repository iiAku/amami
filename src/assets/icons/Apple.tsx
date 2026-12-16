import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

const MACOS_LEAF_PATH =
  "M17,7.81a6.25,6.25,0,0,0,1.28.13,5.64,5.64,0,0,0,4-1.64A5.81,5.81,0,0,0,23.81,1,1,1,0,0,0,23,.19,5.81,5.81,0,0,0,17.7,1.7,5.81,5.81,0,0,0,16.19,7,1,1,0,0,0,17,7.81Z";
const MACOS_BODY_PATH =
  "M28.16,23.28a6,6,0,0,1-.63-10.17,1,1,0,0,0,.41-.68,1,1,0,0,0-.21-.77A11.19,11.19,0,0,0,23.29,8.4a5.59,5.59,0,0,0-4.16,0l-1.79.72a3.62,3.62,0,0,1-2.67,0l-1.8-.72a5.59,5.59,0,0,0-4.16,0A11.08,11.08,0,0,0,2.34,22.12l.35.84a26.81,26.81,0,0,0,3.75,6.5,6.06,6.06,0,0,0,7.75,2.05,4,4,0,0,1,3.62,0,6.06,6.06,0,0,0,7.71-2,27.93,27.93,0,0,0,3.06-4.92A1,1,0,0,0,28.16,23.28Z";

export const AppleIcon = (props: IconProps) => (
  <IconBase
    fill="none"
    stroke="var(--color-gray-450)"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.54"
    viewBox="-4.02 -3.16 38.5 38.5"
    {...props}
  >
    <path d={MACOS_LEAF_PATH} />
    <path d={MACOS_BODY_PATH} />
  </IconBase>
);
