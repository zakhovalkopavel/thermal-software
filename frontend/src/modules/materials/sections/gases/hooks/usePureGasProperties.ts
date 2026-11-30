import { useQueries } from '@tanstack/react-query';
import { fluidPropertiesApi } from '../api/fluid-properties.api';
import { prandtlApi } from '../api/prandtl.api';
import { toPureGasRow } from '../mappers/pure-gas-row.mapper';
import type { FluidBaseInput } from '../types/fluid-base-input.type';
import type { FluidCpResult } from '../types/fluid-cp-result.type';
import type { PureGasPropertyRow } from '../types/pure-gas-property-row.type';
import type { PureGasRequest } from '../types/pure-gas-request.type';
import type { PureGasSpeciesRef } from '../types/pure-gas-species-ref.type';
import type { ScalarDimensionlessResult } from '../types/scalar-dimensionless-result.type';

function speciesKey(gas: PureGasSpeciesRef): string {
  return gas.source === 'registry' ? gas.key : gas.id;
}

function toFluidInput(
  gas: PureGasSpeciesRef,
  T_K: number,
  P_Pa: number,
  phase?: FluidBaseInput['phase'],
): FluidBaseInput {
  const base = { T_fluid_K: T_K, P_Pa, ...(phase ? { phase } : {}) };
  return gas.source === 'registry' ? { ...base, fluid: gas.key } : { ...base, compoundId: gas.id };
}

function rowHasValues(row: PureGasPropertyRow): boolean {
  return (
    row.Cp_J_kgK != null
    || row.Cv_J_kgK != null
    || row.gamma != null
    || row.mu_Pa_s != null
    || row.nu_m2s != null
    || row.rho_kg_m3 != null
    || row.lambda_WmK != null
    || row.Pr != null
  );
}

/** Gas / liquid fluid properties only — solids use `useSolidCompoundProperties`. */
export function usePureGasProperties(request: PureGasRequest | null) {
  const phase = request?.phase;
  const points = request
    ? request.gases.flatMap((gas) =>
        request.temperatures_K.map((T_K) => ({ gas, T_K, P_Pa: request.P_Pa, key: speciesKey(gas) })),
      )
    : [];

  return useQueries({
    queries: points.flatMap(({ gas, T_K, P_Pa }) => {
      const input = toFluidInput(gas, T_K, P_Pa, phase);
      return [
        {
          queryKey: ['materials', 'gas-cp', speciesKey(gas), T_K, P_Pa, phase ?? 'gas'],
          queryFn: () => fluidPropertiesApi.cp(input),
          staleTime: Infinity,
          retry: false,
        },
        {
          queryKey: ['materials', 'gas-prandtl', speciesKey(gas), T_K, P_Pa, phase ?? 'gas'],
          queryFn: () => prandtlApi.calculate(input),
          staleTime: Infinity,
          retry: false,
        },
      ];
    }),
    combine: (results) => {
      const rows: PureGasPropertyRow[] = points.map((point, index) => {
        const cp = results[index * 2];
        const prandtl = results[index * 2 + 1];
        const row = toPureGasRow(
          point.key,
          point.T_K,
          cp?.data as FluidCpResult | undefined,
          prandtl?.data as ScalarDimensionlessResult | undefined,
          [],
        );
        // Soft-fail either side — keep warnings for missing endpoints when the other still yields values.
        const errors: unknown[] = [];
        if (cp?.error && row.Cp_J_kgK == null) errors.push(cp.error);
        if (prandtl?.error && !rowHasValues(row)) errors.push(prandtl.error);
        else if (prandtl?.error && row.Pr == null) errors.push(prandtl.error);
        return { ...row, errors };
      });
      const settled = results.length > 0 && results.every((result) => !result.isPending);
      const allFailed = settled && rows.length > 0 && rows.every((row) => !rowHasValues(row));
      const firstError =
        rows.flatMap((row) => row.errors).find(Boolean)
        ?? points.map((_, index) => results[index * 2]?.error ?? results[index * 2 + 1]?.error).find(Boolean)
        ?? null;
      return {
        rows,
        isLoading: results.some((result) => result.isLoading),
        isComplete: settled,
        allFailed,
        firstError: allFailed ? firstError : null,
      };
    },
  });
}
