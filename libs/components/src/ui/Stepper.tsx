import { cn } from "./utils";

export type StepperProps = {
  steps: string[];
  currentStep: number;
  className?: string;
  "data-testid"?: string;
};

export const Stepper = ({
  steps,
  currentStep,
  className,
  "data-testid": testId = "wizard-stepper",
}: StepperProps) => (
  <ol
    aria-label="Wizard progress"
    className={cn("flex items-start gap-1 overflow-x-auto inline-full", className)}
    data-testid={testId}
  >
    {steps.map((label, index) => {
      const isCompleted = index < currentStep;
      const isCurrent = index === currentStep;
      const isLast = index === steps.length - 1;

      return (
        <li
          aria-current={isCurrent ? "step" : undefined}
          className={cn(
            "flex items-start gap-1 min-inline-0",
            isLast ? "shrink-0" : "flex-1"
          )}
          data-testid={`wizard-step-${index}`}
          key={label}
        >
          <div className="flex flex-col items-center gap-1 min-inline-0">
            <span
              className={cn(
                `
                  flex shrink-0 items-center justify-center rounded-full border
                  font-mono text-xs block-6 inline-6
                `,
                isCurrent
                  ? "border-green text-green-light"
                  : isCompleted
                    ? "border-green bg-green text-white"
                    : "border-gray-600 text-gray-400"
              )}
            >
              {isCompleted ? "✓" : index + 1}
            </span>
            <span
              className={cn(
                "text-center text-[11px] leading-tight",
                isCurrent ? "text-gray-200" : "text-gray-450"
              )}
            >
              {label}
            </span>
          </div>
          {!isLast && (
            <span
              aria-hidden="true"
              className={cn(
                "mbs-3 flex-1 block-px",
                isCompleted ? "bg-green" : "bg-gray-700"
              )}
            />
          )}
        </li>
      );
    })}
  </ol>
);
