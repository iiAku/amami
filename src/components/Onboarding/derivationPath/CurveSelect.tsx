import { SUPPORTED_CURVES, type SupportedCurve } from "@amami/tezos";

import { Select } from "../../Select";

export const DEFAULT_CURVE: SupportedCurve = "ed25519";

const CURVE_LABELS: Record<SupportedCurve, string> = {
  ed25519: "Ed25519 (tz1) — Default",
  secp256k1: "Secp256k1 (tz2)",
  p256: "P-256 (tz3)",
};

const CURVE_OPTIONS = SUPPORTED_CURVES.map(curve => ({
  label: CURVE_LABELS[curve],
  value: curve,
}));

export const CurveSelect = ({
  selected,
  onChange,
}: {
  selected: SupportedCurve;
  onChange: (curve: SupportedCurve) => void;
}) => (
  <div data-testid="curve-select">
    <Select
      onChange={newValue => onChange(newValue as SupportedCurve)}
      options={CURVE_OPTIONS}
      selected={CURVE_OPTIONS.find(option => option.value === selected) ?? CURVE_OPTIONS[0]}
      testId="curve-select"
    />
  </div>
);
