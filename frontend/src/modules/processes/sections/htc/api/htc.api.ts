import { api } from '@/shared/api/client';
import type { BoilingCurve } from '../types/boiling-curve.type';
import type { BoilingCurveRequest } from '../types/boiling-curve-request.type';
import type { HtcDataFluid } from '../types/htc-data-fluid.type';
import type { HtcDataFluidSummary } from '../types/htc-data-fluid-summary.type';
import type { ChfInput } from '../types/chf-input.type';
import type { ChfResult } from '../types/chf-result.type';
import type { BodyGeometryInput } from '../types/body-geometry-input.type';
import type { BodyGeometryResult } from '../types/body-geometry-result.type';
import type { CorrelationInfo } from '../types/correlation-info.type';
import type { DimensionlessInput } from '../types/dimensionless-input.type';
import type { DimensionlessResult } from '../types/dimensionless-result.type';
import type { FluidizedBedLimits } from '../types/fluidized-bed-limits.type';
import type { FlowGeometryInfo } from '../types/flow-geometry-info.type';
import type { FlowModeInfo } from '../types/flow-mode-info.type';
import type { SolutionHtcRequest } from '../types/solution-htc-request.type';
import type { SolutionHtcResult } from '../types/solution-htc-result.type';
import type { SolutionHtcSweepResult } from '../types/solution-htc-sweep-result.type';

export const htcApi = {
  geometries: async (): Promise<FlowGeometryInfo[]> => (await api.get<FlowGeometryInfo[]>('/thermodynamics/geometry/list')).data,
  correlations: async (): Promise<CorrelationInfo[]> => (await api.get<CorrelationInfo[]>('/thermodynamics/correlations')).data,
  flowModes: async (): Promise<FlowModeInfo[]> => (await api.get<FlowModeInfo[]>('/thermodynamics/fluid/flow-modes')).data,
  dimensionless: async (input: DimensionlessInput): Promise<DimensionlessResult> =>
    (await api.post<DimensionlessResult>('/thermodynamics/dimensionless', input)).data,
  fluidizedBedLimits: async (input: DimensionlessInput): Promise<FluidizedBedLimits> =>
    (await api.post<FluidizedBedLimits>('/thermodynamics/fluidized-bed/limits', input)).data,
  boilingCurve: async (input: BoilingCurveRequest): Promise<BoilingCurve> =>
    (await api.post<BoilingCurve>('/thermodynamics/boiling-curve', input)).data,
  htcDataFluids: async (): Promise<HtcDataFluidSummary[]> =>
    (await api.get<HtcDataFluidSummary[]>('/thermodynamics/htc-data')).data,
  htcDataFluid: async (compoundId: string): Promise<HtcDataFluid> =>
    (await api.get<HtcDataFluid>(`/thermodynamics/htc-data/${encodeURIComponent(compoundId)}`)).data,
  chf: async (input: ChfInput): Promise<ChfResult> =>
    (await api.post<ChfResult>('/thermodynamics/chf', input)).data,
  bodyGeometry: async (input: BodyGeometryInput): Promise<BodyGeometryResult> =>
    (await api.post<BodyGeometryResult>('/thermodynamics/body-geometry', input)).data,
  solutionHtc: async (input: SolutionHtcRequest): Promise<SolutionHtcResult> =>
    (await api.post<SolutionHtcResult>('/solutions/htc', input)).data,
  solutionHtcSweep: async (
    input: SolutionHtcRequest & {
      axis: 'temperature' | 'massFraction';
      from: number;
      to: number;
      pointCount: number;
    },
  ): Promise<SolutionHtcSweepResult> =>
    (await api.post<SolutionHtcSweepResult>('/solutions/htc/sweep', input)).data,
  solutionSalts: async (): Promise<Array<{ formula: string; name: string }>> =>
    (await api.get<Array<{ formula: string; name: string }>>('/solutions/salts')).data,
};
