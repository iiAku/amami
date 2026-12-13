import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

// Brand identity of the mark. Keep it separate from the semantic
// --color-orange (warnings/errors/pending): merging them would make errors look
// like brand decoration and the logo look like an error state.
export const MAKI_BRAND_COLOR = "#F74F18";

export const MakiIcon = ({
  fishColor,
  ...props
}: IconProps & { fishColor: string }) => (
  <IconBase viewBox="0 0 38 38" {...props}>
    <rect className="fill-white" x="2" y="2" width="34" height="34" rx="7.74895" />
    <defs>
      <mask id="maki-wallet">
        <rect x="0" y="0" width="38" height="38" fill="white" />
        <path
          d="M2.5 19.2C2.5 22.9 5.5 25.9 9.25 25.9H16.33"
          fill="none"
          stroke="black"
          strokeWidth="1.03125"
        />
        <path
          d="M35.5 19.2C35.5 22.9 32.5 25.9 28.75 25.9H21.67"
          fill="none"
          stroke="black"
          strokeWidth="1.03125"
        />
        <line
          x1="19"
          x2="19"
          y1="29.47"
          y2="35.5"
          stroke="black"
          strokeWidth="1.03125"
        />
        <path
          d="M16.33 18.8V26.8C16.33 28.27 17.53 29.47 19 29.47C20.47 29.47 21.67 28.27 21.67 26.8V18.8"
          fill="none"
          stroke="black"
          strokeWidth="1.03125"
        />
        <circle cx="19" cy="26.6" fill="black" r="0.8343" />
      </mask>
      <filter
        colorInterpolationFilters="sRGB"
        height="120%"
        id="maki-salmon"
        width="120%"
        x="-10%"
        y="-10%"
      >
        <feGaussianBlur in="SourceGraphic" result="blur" stdDeviation="0.15" />
        <feColorMatrix
          in="blur"
          result="rounded"
          type="matrix"
          values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 32 -16"
        />
      </filter>
      <mask id="maki-salmon-veins">
        <rect x="0" y="0" width="38" height="38" fill="white" />
        <line
          stroke="black"
          strokeLinecap="round"
          strokeWidth="1.35"
          x1="7.7"
          x2="15.1"
          y1="17"
          y2="6"
        />
        <line
          stroke="black"
          strokeLinecap="round"
          strokeWidth="1.35"
          x1="15.3"
          x2="22.7"
          y1="17"
          y2="6"
        />
        <line
          stroke="black"
          strokeLinecap="round"
          strokeWidth="1.35"
          x1="22.9"
          x2="30.3"
          y1="17"
          y2="6"
        />
      </mask>
    </defs>
    <rect
      className="fill-black"
      height="32"
      mask="url(#maki-wallet)"
      rx="6.74895"
      width="32"
      x="3"
      y="3"
    />
    <rect
      className="fill-white"
      height="14.9688"
      rx="5.7178"
      width="29.9375"
      x="4.03125"
      y="4.03174"
    />
    <g filter="url(#maki-salmon)">
      <rect
        fill={fishColor}
        height="9.5686"
        mask="url(#maki-salmon-veins)"
        rx="3.018"
        width="24.5374"
        x="6.7305"
        y="6.7327"
      />
    </g>
  </IconBase>
);
