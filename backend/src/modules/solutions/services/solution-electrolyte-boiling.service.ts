import { Injectable } from '@nestjs/common';
import { CompoundData } from '../../../common/thermal/utils/compound-data/compound-data';
import { CompoundLiquidValue } from '../../../common/thermal/utils/compound-data/compound-liquid-value';
import { LALIBERTE_2009_WATER } from '../../heat-treatment/constants/laliberte-2009-water.constants';
import { PropertyRangeFlag } from '../../heat-treatment/enums/property-range-flag.enum';
import { SolutionSelectablePropertyId } from '../../heat-treatment/enums/solution-selectable-property.enum';
import { SolutionSinglePropertyService } from '../../heat-treatment/services/solution-single-property.service';
import { Laliberte2009 } from '../../heat-treatment/utils/laliberte-2009';
import { CompoundFluidPropsService } from '../../thermodynamics/services/compound-fluid-props.service';
import { WaterEnthalpyVaporization } from '../../thermodynamics/utils/water-enthalpy-vaporization';
import { JAMIALAHMADI_ELECTROLYTE } from '../constants/jamialahmadi-electrolyte.constants';
import { SolutionHtcNucleate } from '../types/solution-htc-nucleate.type';
import { JamialahmadiBoilingInput } from '../types/jamialahmadi-boiling-input.type';
import { JamialahmadiElectrolyteBoiling } from '../utils/jamialahmadi-electrolyte-boiling';
import { SolutionBoilingSleService } from './solution-boiling-sle.service';

/**
 * Jamialahmadi 2004 nucleate α for NaCl, Na2SO4, and KNO3 in the printed
 * concentration windows. Tolubinsky stays the path when a printed bubble row exists.
 */
@Injectable()
export class SolutionElectrolyteBoilingService {
  constructor(
    private readonly single: SolutionSinglePropertyService,
    private readonly sle: SolutionBoilingSleService,
    private readonly waterProps: CompoundFluidPropsService,
  ) {}

  evaluate(
    solute: string,
    massFraction: number,
    pressurePa: number,
    surfaceK: number,
  ): SolutionHtcNucleate | null {
    const boilingK = this.sle.boilingTemperature(solute, massFraction, pressurePa);
    if (boilingK === undefined || !(surfaceK > boilingK)) return null;
    if (!JamialahmadiElectrolyteBoiling.row(solute)) return null;
    const input = this.input(solute, massFraction, boilingK, pressurePa);
    if (!input) {
      return this.refused('Jamialahmadi electrolyte boiling needs saturation transport properties');
    }
    if (!JamialahmadiElectrolyteBoiling.covers(solute, input.concentrationKgM3)) {
      return this.refused('Jamialahmadi electrolyte boiling covers the Table 1 concentration window');
    }
    const alpha = JamialahmadiElectrolyteBoiling.alphaFromSuperheat(input, surfaceK - boilingK);
    if (alpha === undefined) {
      return this.refused('Jamialahmadi electrolyte coefficient could not be formed in the Table 1 heat-flux window');
    }
    return {
      alpha_W_m2K: alpha,
      Nu: null,
      capillaryLength_m: null,
      duration_s: null,
      correlation: JAMIALAHMADI_ELECTROLYTE.CORRELATION,
    };
  }

  private input(
    solute: string,
    massFraction: number,
    boilingK: number,
    pressurePa: number,
  ): JamialahmadiBoilingInput | undefined {
    const rho = this.property(SolutionSelectablePropertyId.Density, solute, massFraction, boilingK, pressurePa);
    const lambda = this.property(
      SolutionSelectablePropertyId.ThermalConductivity, solute, massFraction, boilingK, pressurePa,
    );
    const cp = this.property(
      SolutionSelectablePropertyId.HeatCapacity, solute, massFraction, boilingK, pressurePa,
    );
    const concentration = rho === undefined
      ? undefined
      : JamialahmadiElectrolyteBoiling.concentrationKgM3(massFraction, rho);
    const pc = this.waterCriticalPressurePa();
    const water = this.waterProps.resolve(
      CompoundLiquidValue.forTransport(JAMIALAHMADI_ELECTROLYTE.WATER_COMPOUND_ID),
      boilingK,
      pressurePa,
      true,
    );
    const waterCpKj = Laliberte2009.waterHeatCapacity(
      boilingK - JAMIALAHMADI_ELECTROLYTE.CELSIUS_OFFSET_K,
    );
    const waterCp = waterCpKj === undefined
      ? undefined
      : waterCpKj * LALIBERTE_2009_WATER.HEAT_CAPACITY_TO_SI;
    let latent: number;
    try {
      latent = WaterEnthalpyVaporization.at(boilingK);
    } catch {
      return undefined;
    }
    if (
      rho === undefined || lambda === undefined || cp === undefined || concentration === undefined
      || pc === undefined || !(pc > 0) || waterCp === undefined
      || !Number.isFinite(water.lambda) || !Number.isFinite(water.rho_kg_m3)
    ) {
      return undefined;
    }
    return {
      solute,
      concentrationKgM3: concentration,
      densityKgM3: rho,
      latentHeatJKg: latent,
      reducedPressure: pressurePa / pc,
      lambdaWmK: lambda,
      heatCapacityJKgK: cp,
      waterLambdaWmK: water.lambda,
      waterDensityKgM3: water.rho_kg_m3,
      waterHeatCapacityJKgK: waterCp,
    };
  }

  private waterCriticalPressurePa(): number | undefined {
    const meta = CompoundData.loadIndex().compounds[JAMIALAHMADI_ELECTROLYTE.WATER_COMPOUND_ID];
    if (!meta) return undefined;
    const record = CompoundData.loadFile(meta.file).entries[meta.entry];
    const value = record?.properties?.criticalPressure?.[0]?.value;
    return typeof value === 'number' && value > 0 ? value : undefined;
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
      correlation: JAMIALAHMADI_ELECTROLYTE.CORRELATION,
      message,
    };
  }
}
