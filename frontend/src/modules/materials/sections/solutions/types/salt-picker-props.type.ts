import type { SolutionSaltSummary } from './solution-salt-summary.type';

export type SaltPickerProps = {
  salts: SolutionSaltSummary[];
  value: string | null;
  excludeFormulas: string[];
  onChange: (formula: string | null) => void;
  label: string;
};
