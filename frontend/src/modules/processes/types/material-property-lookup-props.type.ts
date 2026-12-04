import type { MaterialPickerKind } from '../../materials';
import type { MaterialLambdaDiffusivity } from './material-lambda-diffusivity.type';

export type MaterialPropertyLookupProps = {
  title?: string;
  onApplyLambda: (lambda_WmK: number) => void;
  /** Omit to hide the "Use ε" action. */
  onApplyEmissivity?: (emissivity: number) => void;
  /**
   * When set, look up λ at a user-selected temperature and apply λ together with
   * calculated a = λ/(ρ·Cp) in one update (thermal-distribution).
   */
  onApplyLambdaAndDiffusivity?: (values: MaterialLambdaDiffusivity) => void;
  /** Default lookup temperature [°C] (e.g. integer midpoint of T₀–T_c). */
  defaultTemperature_C?: number | null;
  /** Override picker kinds (default: wall metal + refractory). */
  kinds?: MaterialPickerKind[];
};
