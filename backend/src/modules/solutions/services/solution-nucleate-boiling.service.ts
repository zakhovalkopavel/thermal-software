import { Injectable } from '@nestjs/common';
import { FLUID_REGISTRY } from '../../../common/thermal/compound/gas';
import { PropertyRangeFlag } from '../../heat-treatment/enums/property-range-flag.enum';
import { HeatTreatmentDatasetKind } from '../../heat-treatment/enums/heat-treatment-dataset-kind.enum';
import { SolutionSelectablePropertyId } from '../../heat-treatment/enums/solution-selectable-property.enum';
import { SolutionSinglePropertyService } from '../../heat-treatment/services/solution-single-property.service';
import { QuenchantModelParameter } from '../../heat-treatment/types/quenchant-model-parameter.type';
import { HeatTreatmentDataset } from '../../heat-treatment/utils/heat-treatment-dataset';
import { DensityModel } from '../../thermodynamics/enums/density-model.enum';
import { GasDensity } from '../../thermodynamics/utils/density/gas-density';
import { WaterEnthalpyVaporization } from '../../thermodynamics/utils/water-enthalpy-vaporization';
import { JAMIALAHMADI_ELECTROLYTE } from '../constants/jamialahmadi-electrolyte.constants';
import { TOLUBINSKY_KOBASKO } from '../constants/tolubinsky-kobasko.constants';
import { SolutionHtcPartDto } from '../dto/solution-htc-part.dto';
import { SolutionHtcNucleate } from '../types/solution-htc-nucleate.type';
import { TolubinskyKobasko } from '../utils/tolubinsky-kobasko';
import { SolutionBoilingSleService } from './solution-boiling-sle.service';
import { SolutionElectrolyteBoilingService } from './solution-electrolyte-boiling.service';

/**
 * Tolubinsky nucleate α from Nu, and Kobasko duration when part data are present.
 * Natural-convection HTC stays a separate result.
 */
@Injectable()
export class SolutionNucleateBoilingService {
  constructor(
    private readonly single: SolutionSinglePropertyService,
    private readonly sle: SolutionBoilingSleService,
    private readonly electrolyte: SolutionElectrolyteBoilingService,
  ) {}

  evaluate(
    solute: string,
    massFraction: number,
    temperatureK: number,
    pressurePa: number,
    surfaceK: number,
    alphaConv: number | null,
    part?: SolutionHtcPartDto,
  ): SolutionHtcNucleate | null {
    const boilingK = this.sle.boilingTemperature(solute, massFraction, pressurePa);
    if (boilingK === undefined || !(surfaceK > boilingK)) return null;
    const growth = TolubinskyKobasko.bubbleGrowthRate(solute, massFraction);
    if (growth === undefined) {
      return this.electrolyte.evaluate(solute, massFraction, pressurePa, surfaceK)
        ?? this.refused('Nucleate boiling needs a printed bubble row and saturation transport properties');
    }
    const sigma = this.property(SolutionSelectablePropertyId.SurfaceTension, solute, massFraction, boilingK, pressurePa);
    const rhoL = this.property(SolutionSelectablePropertyId.Density, solute, massFraction, boilingK, pressurePa);
    const mu = this.property(SolutionSelectablePropertyId.Viscosity, solute, massFraction, boilingK, pressurePa);
    const lambda = this.property(SolutionSelectablePropertyId.ThermalConductivity, solute, massFraction, boilingK, pressurePa);
    const cp = this.property(SolutionSelectablePropertyId.HeatCapacity, solute, massFraction, boilingK, pressurePa);
    if (sigma === undefined || rhoL === undefined
      || mu === undefined || lambda === undefined || cp === undefined) {
      return this.refused('Nucleate boiling needs a printed bubble row and saturation transport properties');
    }
    const vapor = FLUID_REGISTRY.H2O;
    if (!vapor) return this.refused('Water vapour density is unavailable');
    let rhoV: number;
    let latent: number;
    try {
      // Tolubinsky: liquid and vapour properties on the saturation line at T_b, P.
      rhoV = GasDensity.forCompound(vapor, boilingK, pressurePa, DensityModel.Helmholtz);
      latent = WaterEnthalpyVaporization.at(boilingK);
    } catch {
      return this.refused('Saturation vapour density or latent heat is unavailable');
    }
    const capillary = TolubinskyKobasko.capillaryLength(sigma, rhoL, rhoV);
    const nuKinematic = mu / rhoL;
    const diffusivity = lambda / (rhoL * cp);
    const prandtl = nuKinematic / diffusivity;
    const superheat = surfaceK - boilingK;
    const alpha = TolubinskyKobasko.alphaFromSuperheat(
      lambda, sigma, rhoL, rhoV, diffusivity, nuKinematic, latent, growth, superheat,
    );
    if (capillary === undefined || alpha === undefined) {
      return this.refused('Tolubinsky nucleate coefficient could not be formed');
    }
    const heatFlux = alpha * superheat;
    const k = TolubinskyKobasko.kFactor(heatFlux, latent, rhoV, growth);
    const nu = k === undefined ? undefined : TolubinskyKobasko.nusselt(k, prandtl);
    const recovered = nu === undefined ? undefined : TolubinskyKobasko.alphaFromNu(nu, lambda, capillary);
    const duration = this.duration(part, alphaConv);
    return {
      alpha_W_m2K: recovered ?? alpha,
      Nu: nu ?? null,
      capillaryLength_m: capillary,
      duration_s: duration ?? null,
      correlation: JAMIALAHMADI_ELECTROLYTE.TOLUBINSKY_CORRELATION,
      message: duration === undefined && part ? 'Kobasko duration needs part conductivity for Bi' : undefined,
    };
  }

  private duration(part: SolutionHtcPartDto | undefined, alphaConv: number | null): number | undefined {
    if (!part || alphaConv === null || !(alphaConv > 0)) return undefined;
    const lambda = part.conductivityWmK;
    if (lambda === undefined || !(lambda > 0)) return undefined;
    const radius = part.radiusM ?? part.thicknessM / 2;
    const biot = (alphaConv * radius) / lambda;
    const omegaTable = HeatTreatmentDataset.loadRecord<QuenchantModelParameter>(
      HeatTreatmentDatasetKind.QuenchantModelParameter,
      TOLUBINSKY_KOBASKO.OMEGA_BI_ID,
    );
    const shapeTable = HeatTreatmentDataset.loadRecord<QuenchantModelParameter>(
      HeatTreatmentDatasetKind.QuenchantModelParameter,
      TOLUBINSKY_KOBASKO.SHAPE_FACTOR_ID,
    );
    const omegaRows = (omegaTable?.rows ?? [])
      .map((row) => ({ Bi: Number(row.Bi), omega: Number(row.omega) }))
      .filter((row) => Number.isFinite(row.Bi) && Number.isFinite(row.omega));
    const form = (shapeTable?.rows ?? []).find((row) => row.form === part.shape);
    const kF = form ? Number(form.kF) : undefined;
    const omega = TolubinskyKobasko.interpolateOmega(biot, omegaRows);
    if (omega === undefined || kF === undefined) return undefined;
    return TolubinskyKobasko.duration(omega, kF, part.thicknessM, part.diffusivityM2s);
  }

  private property(
    property: SolutionSelectablePropertyId,
    solute: string,
    massFraction: number,
    temperatureK: number,
    pressurePa: number,
  ): number | undefined {
    const result = this.single.evaluate(property, {
      solute, massFraction, temperatureK, pressurePa,
    }).result;
    if (result.flag === PropertyRangeFlag.Refused || result.value === null) return undefined;
    return result.value;
  }

  private refused(message: string): SolutionHtcNucleate {
    return {
      alpha_W_m2K: null,
      Nu: null,
      capillaryLength_m: null,
      duration_s: null,
      correlation: JAMIALAHMADI_ELECTROLYTE.TOLUBINSKY_CORRELATION,
      message,
    };
  }
}
