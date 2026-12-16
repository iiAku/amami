import { cn } from "@amami/components";
import { TZ4_URL } from "../views/guides/constants";
import { ExternalLinkIcon } from "../assets/icons";
import { ExternalLink } from "./ExternalLink";

export const Tz4LearnMoreLink = ({ className }: { className?: string }) => (
  <ExternalLink
    className={cn("gap-1 text-sm font-semibold text-green", className)}
    href={TZ4_URL}
  >
    <span className="underline">Learn more about tz4 addresses</span>
    <ExternalLinkIcon aria-hidden="true" className="block-3.5 inline-3.5" stroke="currentColor" />
  </ExternalLink>
);
