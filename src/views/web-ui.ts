// The web bundle imports UI primitives directly instead of through the
// `@amami/components` barrel: the barrel re-exports the whole app UI and would
// pull Redux/Taquito into the standalone landing. Add the app primitives the
// landing or legal pages need here.
export { ReactIdenticon } from "../../libs/components/src/components/ReactIdenticon";
export { Button, ButtonLink } from "../../libs/components/src/ui/button";
export { Card } from "../../libs/components/src/ui/data-display";
export { Capsule, Separator } from "../../libs/components/src/ui/primitives";
export { cn } from "../../libs/components/src/ui/utils";
export { hashString } from "../../libs/components/src/utils/hash";
export { AccountTileBase, gradientFromColor } from "../components/AccountTile/AccountTileBase";
export { AppVersion } from "../components/AppVersion";
export { CircleIcon } from "../components/CircleIcon";

export const networkGradient = (rgb: string) =>
  `linear-gradient(180deg, rgba(${rgb}, 0.35) -41.53%, rgba(${rgb}, 0.00) 34.71%)`;

export const MAINNET_GRADIENT = networkGradient("0, 231, 182");
