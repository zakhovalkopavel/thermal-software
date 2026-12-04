import { useQueries } from '@tanstack/react-query';
import type { PureGasPropertyRow } from '../../gases/types/pure-gas-property-row.type';
import { solidPropertiesApi } from '../api/solid-properties.api';
import type { SolidCpResult } from '../types/solid-cp-result.type';
import type { SolidThermalConductivityResult } from '../types/solid-thermal-conductivity-result.type';

export type SolidCompoundPropertiesRequest = {
  compoundId: string;
  temperatures_K: number[];
};

export function useSolidCompoundProperties(request: SolidCompoundPropertiesRequest | null) {
  const points = request
    ? request.temperatures_K.map((T_K) => ({ compoundId: request.compoundId, T_K }))
    : [];

  return useQueries({
    queries: points.flatMap(({ compoundId, T_K }) => [
      {
        queryKey: ['materials', 'solid-cp', compoundId, T_K],
        queryFn: () => solidPropertiesApi.cp({ compoundId, T_K }),
        staleTime: Infinity,
        retry: false,
      },
      {
        queryKey: ['materials', 'solid-lambda', compoundId, T_K],
        queryFn: () => solidPropertiesApi.thermalConductivity({ compoundId, T_K }),
        staleTime: Infinity,
        retry: false,
      },
    ]),
    combine: (results) => {
      const rows: PureGasPropertyRow[] = points.map((point, index) => {
        const cp = results[index * 2];
        const lambda = results[index * 2 + 1];
        const cpData = cp?.data as SolidCpResult | undefined;
        const lambdaData = lambda?.data as SolidThermalConductivityResult | undefined;
        const lambdaFailed = Boolean(lambda?.error);
        return {
          gas: point.compoundId,
          T_K: point.T_K,
          Cp_J_kgK: cpData?.Cp_J_kgK,
          molecularWeight_kg_mol: cpData?.molecularWeight_kg_mol,
          lambda_WmK: lambdaFailed ? undefined : lambdaData?.lambda,
          errors: cp?.error ? [cp.error] : [],
        };
      });
      const settled = results.length > 0 && results.every((result) => !result.isPending);
      const cpFailed =
        points.length > 0 && points.every((_, index) => Boolean(results[index * 2]?.error));
      const firstCpError = points.map((_, index) => results[index * 2]?.error).find(Boolean) ?? null;
      return {
        rows,
        isLoading: results.some((result) => result.isLoading),
        isComplete: settled,
        allFailed: settled && cpFailed,
        firstError: firstCpError,
      };
    },
  });
}
