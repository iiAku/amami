import { cn } from "@amami/components";
import { TZ4_URL } from "../views/guides/constants";
import { ExternalLinkIcon } from "../assets/icons";
import { ExternalLink } from "./ExternalLink";

export const Tz4LearnMoreLink = ({
  className,
  label = "Learn more about tz4 addresses",
  href = TZ4_URL,
}: {
  className?: string;
  label?: string;
  href?: string;
}) => (
  <ExternalLink
    className={cn("gap-1 text-sm font-semibold text-green", className)}
    href={href}
  >
    <span className="underline">{label}</span>
    <ExternalLinkIcon aria-hidden="true" className="block-3.5 inline-3.5" stroke="currentColor" />
  </ExternalLink>
);
