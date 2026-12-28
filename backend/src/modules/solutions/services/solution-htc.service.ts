import { BadRequestException, Injectable } from '@nestjs/common';
import { PHYSICAL_CONSTANTS } from '../../../common/thermal/constants/physical.constants';
import { PropertyRangeFlag } from '../../heat-treatment/enums/property-range-flag.enum';
import { SolutionPropertyService } from '../../heat-treatment/services/solution-property.service';
import { DimensionlessInputDto } from '../../thermodynamics/dto/dimensionless/dimensionless-input.dto';
import { ResolvedDimensionlessPropsDto } from '../../thermodynamics/dto/dimensionless/resolved-dimensionless-props.dto';
import { DimensionlessNumbersService } from '../../thermodynamics/services/dimensionless-numbers.service';
import { SolutionHtcComparisonDto } from '../dto/solution-htc-comparison.dto';
import { SolutionHtcQueryDto } from '../dto/solution-htc-query.dto';
import { SolutionHtcSweepQueryDto } from '../dto/solution-htc-sweep-query.dto';
import { SolutionSweepAxis } from '../enums/solution-sweep-axis.enum';
import { SolutionHtcPoint } from '../types/solution-htc-point.type';
import { SolutionHtcResult } from '../types/solution-htc-result.type';
import { SolutionHtcSweepResult } from '../types/solution-htc-sweep-result.type';
import { SolutionBoilingSleService } from './solution-boiling-sle.service';
import { SolutionExpansionService } from './solution-expansion.service';
import { SolutionNucleateBoilingService } from './solution-nucleate-boiling.service';
import { SolutionPropertySweepService } from './solution-property-sweep.service';
import { SolutionHtcRegime } from '../enums/solution-htc-regime.enum';
import { HtcRegimeHintService } from '../../thermodynamics/services/htc-regime-hint.service';

/**
 * Natural-convection HTC for a solution: transport, β from density, Grashof, Nu, h.
 * Comparison points refuse independently of the primary series.
 */
@Injectable()
export class SolutionHtcService {
  constructor(
    private readonly properties: SolutionPropertyService,
    private readonly sle: SolutionBoilingSleService,
    private readonly expansion: SolutionExpansionService,
    private readonly nucleate: SolutionNucleateBoilingService,
    private readonly numbers: DimensionlessNumbersService,
    private readonly hint: HtcRegimeHintService,
  ) {}

  evaluate(query: SolutionHtcQueryDto): SolutionHtcResult {
    return {
      primary: this.point(query, query.solute, query.massFraction, query.temperatureK),
      comparison: query.comparison
        ? this.comparisonPoint(query, query.comparison)
        : null,
      regimeHint: this.hint.forSolution({
        temperatureK: query.temperatureK,
        T_surface_K: query.T_surface_K,
        boilingTemperature_K: this.sle.boilingTemperature(
          query.solute, query.massFraction, query.pressurePa,
        ),
      }),
    };
  }

  sweep(query: SolutionHtcSweepQueryDto): SolutionHtcSweepResult {
    this.assertFixed(query);
    const axisValues = SolutionPropertySweepService.grid(query.from, query.to, query.pointCount);
    const primary = axisValues.map((axisValue) => this.sweepPoint(query, axisValue, false));
    const comparison = query.comparison
      ? axisValues.map((axisValue) => this.sweepPoint(query, axisValue, true))
      : null;
    return { axis: query.axis, primary, comparison };
  }

  private sweepPoint(
    query: SolutionHtcSweepQueryDto,
    axisValue: number,
    comparison: boolean,
  ): SolutionHtcPoint {
    const baseSolute = comparison ? (query.comparison?.solute ?? query.solute) : query.solute;
    const baseW = comparison
      ? (query.comparison?.massFraction ?? query.massFraction ?? query.from)
      : (query.massFraction ?? query.from);
    const baseT = comparison
      ? (query.comparison?.temperatureK ?? query.temperatureK ?? query.from)
      : (query.temperatureK ?? query.from);
    const temperatureK = query.axis === SolutionSweepAxis.Temperature ? axisValue : baseT;
    const massFraction = query.axis === SolutionSweepAxis.MassFraction ? axisValue : baseW;
    return this.point(
      {
        ...query,
        solute: baseSolute,
        massFraction,
        temperatureK,
      } as SolutionHtcQueryDto,
      baseSolute,
      massFraction,
      temperatureK,
    );
  }

  private comparisonPoint(
    query: SolutionHtcQueryDto,
    comparison: SolutionHtcComparisonDto,
  ): SolutionHtcPoint {
    return this.point(
      query,
      comparison.solute ?? query.solute,
      comparison.massFraction ?? query.massFraction,
      comparison.temperatureK ?? query.temperatureK,
    );
  }

  private point(
    query: SolutionHtcQueryDto,
    solute: string,
    massFraction: number,
    temperatureK: number,
  ): SolutionHtcPoint {
    const refused = (message: string): SolutionHtcPoint => this.empty(solute, massFraction, temperatureK, message);
    const window = this.sle.window({ solute, massFraction, temperatureK, pressurePa: query.pressurePa });
    if (!window.inside) return refused(window.reason ?? 'Outside the homogeneous liquid window');
    const bundle = this.properties.predict({
      solute, massFraction, temperatureK, pressurePa: query.pressurePa,
    });
    const rho = this.value(bundle.density);
    const mu = this.value(bundle.viscosity);
    const lambda = this.value(bundle.thermalConductivity);
    const cp = this.value(bundle.heatCapacity);
    if (rho === undefined || mu === undefined || lambda === undefined || cp === undefined) {
      return refused('A required transport property was refused');
    }
    const beta = this.expansion.beta(solute, massFraction, temperatureK, query.pressurePa);
    if (beta === undefined) return refused('Volumetric expansion from density was refused');
    const nu = mu / rho;
    const Pr = this.numbers.prandtl(mu, cp, lambda);
    let L: number;
    try {
      L = this.numbers.characteristicLength(query.geometry, query.dimensions);
    } catch {
      return refused('Geometry dimensions are incomplete');
    }
    if (!(L > 0) || !(nu > 0)) return refused('Characteristic length or kinematic viscosity is invalid');
    const g = query.g_m_s2 ?? PHYSICAL_CONSTANTS.STANDARD_GRAVITY_M_S2;
    const Gr = this.numbers.grashofFromBeta(query.T_surface_K, temperatureK, L, nu, beta, g);
    const Ra = Gr * Pr;
    const dto = {
      geometry: query.geometry,
      dimensions: query.dimensions,
      T_fluid_K: temperatureK,
      T_surface_K: query.T_surface_K,
      w_m_s: 0,
      P_Pa: query.pressurePa,
      g_m_s2: g,
    } as DimensionlessInputDto;
    const resolved: ResolvedDimensionlessPropsDto = {
      Re: 0, Pr, Gr, Ra, lambda, mu_f: mu, nu_f: nu,
    };
    let nusselt;
    try {
      nusselt = this.numbers.nusselt(dto, resolved);
    } catch {
      return refused('Natural-convection Nusselt evaluation failed');
    }
    const h = nusselt.h_W_m2K ?? (nusselt.Nu * lambda) / L;
    const nucleate = query.regime === SolutionHtcRegime.Convection
      ? null
      : this.nucleate.evaluate(
        solute, massFraction, temperatureK, query.pressurePa, query.T_surface_K, h, query.part,
      );
    if (query.regime === SolutionHtcRegime.Nucleate) {
      if (!nucleate || nucleate.alpha_W_m2K === null) {
        return refused(nucleate?.message ?? 'Nucleate boiling requires the wall above saturation');
      }
      return {
        solute, massFraction, temperatureK, flag: 'in_range',
        h_W_m2K: nucleate.alpha_W_m2K, Nu: nucleate.Nu, Pr, Gr, Ra, beta_1_K: beta,
        density_kg_m3: rho, viscosity_Pa_s: mu, thermalConductivity_W_mK: lambda,
        heatCapacity_J_kgK: cp, correlation: nucleate.correlation, nucleate,
      };
    }
    return {
      solute, massFraction, temperatureK, flag: 'in_range',
      h_W_m2K: h, Nu: nusselt.Nu, Pr, Gr, Ra, beta_1_K: beta,
      density_kg_m3: rho, viscosity_Pa_s: mu, thermalConductivity_W_mK: lambda,
      heatCapacity_J_kgK: cp, correlation: nusselt.correlation, nucleate,
    };
  }

  private value(prediction: { flag: PropertyRangeFlag; value: number | null }): number | undefined {
    if (prediction.flag === PropertyRangeFlag.Refused || prediction.value === null) return undefined;
    return prediction.value;
  }

  private empty(
    solute: string,
    massFraction: number,
    temperatureK: number,
    message: string,
  ): SolutionHtcPoint {
    return {
      solute, massFraction, temperatureK, flag: 'refused', message,
      h_W_m2K: null, Nu: null, Pr: null, Gr: null, Ra: null, beta_1_K: null,
      density_kg_m3: null, viscosity_Pa_s: null, thermalConductivity_W_mK: null,
      heatCapacity_J_kgK: null, correlation: null, nucleate: null,
    };
  }

  private assertFixed(query: SolutionHtcSweepQueryDto): void {
    if (query.axis === SolutionSweepAxis.Temperature && query.massFraction === undefined) {
      throw new BadRequestException('massFraction is required when axis is temperature');
    }
    if (query.axis === SolutionSweepAxis.MassFraction && query.temperatureK === undefined) {
      throw new BadRequestException('temperatureK is required when axis is massFraction');
    }
  }
}
