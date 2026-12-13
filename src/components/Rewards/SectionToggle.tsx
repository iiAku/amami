import { cn } from "@amami/components";

import { type RewardsSection } from "./types";

const SECTIONS: { value: RewardsSection; label: string }[] = [
  { value: "delegation", label: "Delegation" },
  { value: "staking", label: "Staking" },
];

/**
 * Two-button toggle used to switch between delegation and staking.
 *
 * - `full`: stretches to the container width, used in the narrow account drawer.
 * - `compact`: hugs its content, used on wide pages where a full width toggle
 *   would look oversized.
 */
export const SectionToggle = ({
  value,
  onChange,
  layout = "full",
}: {
  value: RewardsSection;
  onChange: (value: RewardsSection) => void;
  layout?: "full" | "compact";
}) => (
  <div
    aria-label="Rewards section"
    className={cn(
      "flex rounded-md bg-gray-800 p-1",
      layout === "full" ? "inline-full" : "inline-flex"
    )}
    role="group"
  >
    {SECTIONS.map(({ value: option, label }) => {
      const isActive = option === value;

      return (
        <button
          aria-pressed={isActive}
          className={cn(
            `rounded-sm px-3 py-1.5 text-sm font-medium transition-colors`,
            layout === "full" && "flex-1",
            isActive ? "bg-gray-700 text-white" : `
              text-gray-400
              hover:text-white
            `
          )}
          data-testid={`rewards-section-${option}`}
          key={option}
          onClick={() => onChange(option)}
          type="button"
        >
          {label}
        </button>
      );
    })}
  </div>
);
