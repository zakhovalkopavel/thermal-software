import { Injectable } from '@nestjs/common';
import { FLUID_REGISTRY } from '../../../common/thermal/compound/gas';
import { CompoundGasConstants } from '../../../common/thermal/utils/compound-data/compound-gas-constants';
import { PropertyRangeFlag } from '../../heat-treatment/enums/property-range-flag.enum';
import { SolutionSelectablePropertyId } from '../../heat-treatment/enums/solution-selectable-property.enum';
import { SolutionSinglePropertyService } from '../../heat-treatment/services/solution-single-property.service';
import { LIQUID_FLUID } from '../../thermodynamics/constants/liquid-fluid.constants';
import { ChfInputDto } from '../../thermodynamics/dto/dimensionless/chf-input.dto';
import { DimensionlessInputDto } from '../../thermodynamics/dto/dimensionless/dimensionless-input.dto';
import { ChfGeometry } from '../../thermodynamics/enums/chf-geometry.enum';
import { FlowGeometry } from '../../thermodynamics/enums/flow-geometry.enum';
import { FluidPhase } from '../../thermodynamics/enums/fluid-phase.enum';
import { DensityModel } from '../../thermodynamics/enums/density-model.enum';
import { GasDensity } from '../../thermodynamics/utils/density/gas-density';
import { WaterEnthalpyVaporization } from '../../thermodynamics/utils/water-enthalpy-vaporization';
import { SolutionPoolBoilingRequest } from '../types/solution-pool-boiling-request.type';
import { SolutionBoilingSleService } from './solution-boiling-sle.service';

/**
 * Saturation-line pool-boiling and CHF inputs from solution transport plus
 * water vapour density and latent heat.
 */
@Injectable()
export class SolutionPoolBoilingPropsService {
  constructor(
    private readonly single: SolutionSinglePropertyService,
    private readonly sle: SolutionBoilingSleService,
  ) {}

  resolve(
    solute: string,
    massFraction: number,
    bathK: number,
    pressurePa: number,
    surfaceK: number,
    geometry: FlowGeometry,
    cylinderRadiusM: number | undefined,
    g_m_s2?: number,
  ): SolutionPoolBoilingRequest | undefined {
    const boilingK = this.sle.boilingTemperature(solute, massFraction, pressurePa);
    if (boilingK === undefined || !(surfaceK > boilingK)) return undefined;
    const rhoL = this.property(SolutionSelectablePropertyId.Density, solute, massFraction, boilingK, pressurePa);
    const mu = this.property(SolutionSelectablePropertyId.Viscosity, solute, massFraction, boilingK, pressurePa);
    const lambda = this.property(
      SolutionSelectablePropertyId.ThermalConductivity, solute, massFraction, boilingK, pressurePa,
    );
    const cp = this.property(SolutionSelectablePropertyId.HeatCapacity, solute, massFraction, boilingK, pressurePa);
    const sigma = this.property(
      SolutionSelectablePropertyId.SurfaceTension, solute, massFraction, boilingK, pressurePa,
    );
    const vapor = this.vapor(boilingK, pressurePa);
    if (
      rhoL === undefined || mu === undefined || lambda === undefined || cp === undefined
      || sigma === undefined || vapor === undefined
    ) {
      return undefined;
    }
    return {
      boilingK,
      film: this.filmDto(
        bathK, pressurePa, surfaceK, boilingK, rhoL, mu, lambda, cp, sigma, vapor, g_m_s2,
      ),
      chf: this.chfDto(
        bathK, pressurePa, boilingK, rhoL, mu, cp, sigma, vapor, geometry, cylinderRadiusM, g_m_s2,
      ),
    };
  }

  private filmDto(
    bathK: number,
    pressurePa: number,
    surfaceK: number,
    boilingK: number,
    rhoL: number,
    mu: number,
    lambda: number,
    cp: number,
    sigma: number,
    vapor: { rhoV: number; latent: number; pc: number; mr: number },
    g_m_s2?: number,
  ): DimensionlessInputDto {
    return {
      geometry: FlowGeometry.POOL_BOILING,
      compoundId: LIQUID_FLUID.waterCompoundId,
      phase: FluidPhase.Liquid,
      T_fluid_K: bathK,
      T_surface_K: surfaceK,
      P_Pa: pressurePa,
      ...(g_m_s2 !== undefined ? { g_m_s2 } : {}),
      poolBoiling: {
        T_sat_K: boilingK,
        rho_l: rhoL,
        rho_v: vapor.rhoV,
        mu_l: mu,
        lambda_l: lambda,
        Cp_l: cp,
        sigma,
        h_fg: vapor.latent,
        Pc_Pa: vapor.pc,
        Mr_kg_mol: vapor.mr,
      },
    } as DimensionlessInputDto;
  }

  private chfDto(
    bathK: number,
    pressurePa: number,
    boilingK: number,
    rhoL: number,
    mu: number,
    cp: number,
    sigma: number,
    vapor: { rhoV: number; latent: number },
    geometry: FlowGeometry,
    cylinderRadiusM: number | undefined,
    g_m_s2?: number,
  ): ChfInputDto {
    const cylinder = geometry === FlowGeometry.HORIZONTAL_CYLINDER
      || geometry === FlowGeometry.CYLINDER_CROSSFLOW;
    return {
      geometry: cylinder ? ChfGeometry.HorizontalCylinder : ChfGeometry.LargePlate,
      phase: FluidPhase.Liquid,
      T_sat_K: boilingK,
      P_Pa: pressurePa,
      deltaT_sub_K: Math.max(0, boilingK - bathK),
      ...(g_m_s2 !== undefined ? { g_m_s2 } : {}),
      ...(cylinder && cylinderRadiusM !== undefined && cylinderRadiusM > 0
        ? { length_m: cylinderRadiusM }
        : {}),
      overrides: {
        rho_l: rhoL,
        rho_v: vapor.rhoV,
        mu_l: mu,
        Cp_l: cp,
        sigma,
        h_fg: vapor.latent,
      },
    };
  }

  private vapor(
    boilingK: number,
    pressurePa: number,
  ): { rhoV: number; latent: number; pc: number; mr: number } | undefined {
    const vapor = FLUID_REGISTRY.H2O;
    if (!vapor) return undefined;
    try {
      const rhoV = GasDensity.forCompound(vapor, boilingK, pressurePa, DensityModel.Helmholtz);
      const latent = WaterEnthalpyVaporization.at(boilingK);
      const constants = CompoundGasConstants.forCompound(LIQUID_FLUID.waterCompoundId);
      const pc = constants.criticalPressure_Pa;
      const mr = constants.molecularWeight_kg_mol;
      if (!(rhoV > 0) || !(latent > 0) || !pc || !(pc > 0) || !mr || !(mr > 0)) return undefined;
      return { rhoV, latent, pc, mr };
    } catch {
      return undefined;
    }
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
}
