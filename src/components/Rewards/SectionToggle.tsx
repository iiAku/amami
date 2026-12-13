import { type RewardsSection } from "./types";

const SECTIONS: { value: RewardsSection; label: string }[] = [
  { value: "delegation", label: "Delegation" },
  { value: "staking", label: "Staking" },
];

/** Full width two-button toggle used to switch between delegation and staking. */
export const SectionToggle = ({
  value,
  onChange,
}: {
  value: RewardsSection;
  onChange: (value: RewardsSection) => void;
}) => (
  <div
    aria-label="Rewards section"
    className="flex rounded-md bg-gray-800 p-1 inline-full"
    role="group"
  >
    {SECTIONS.map(({ value: option, label }) => {
      const isActive = option === value;

      return (
        <button
          aria-pressed={isActive}
          className={`
            flex-1 rounded-sm px-3 py-1.5 text-sm font-medium transition-colors
            ${
              isActive
                ? "bg-gray-700 text-white"
                : `
                  text-gray-400
                  hover:text-white
                `
            }
          `}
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
