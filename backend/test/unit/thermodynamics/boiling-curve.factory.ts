import { MetalThermalService } from '../../../src/modules/metals/services/metal-thermal.service';
import { BoilingConvectionService } from '../../../src/modules/thermodynamics/services/boiling-convection.service';
import { BoilingCurveModelService } from '../../../src/modules/thermodynamics/services/boiling-curve-model.service';
import { BoilingCurveService } from '../../../src/modules/thermodynamics/services/boiling-curve.service';
import { BoilingPropsService } from '../../../src/modules/thermodynamics/services/boiling-props.service';
import { ChfFilmService } from '../../../src/modules/thermodynamics/services/chf-film.service';
import { ChfService } from '../../../src/modules/thermodynamics/services/chf.service';
import { CompoundFluidPropsService } from '../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { GasPropertiesService } from '../../../src/modules/thermodynamics/services/gas-properties.service';
import { LeidenfrostClassicalService } from '../../../src/modules/thermodynamics/services/leidenfrost-classical.service';
import { LeidenfrostImmersionService } from '../../../src/modules/thermodynamics/services/leidenfrost-immersion.service';
import { LeidenfrostPropsService } from '../../../src/modules/thermodynamics/services/leidenfrost-props.service';
import { PoolBoilingFilmService } from '../../../src/modules/thermodynamics/services/pool-boiling-film.service';
import { PoolBoilingRangeService } from '../../../src/modules/thermodynamics/services/pool-boiling-range.service';
import { TransportService } from '../../../src/modules/thermodynamics/services/transport.service';
import { leidenfrostGate } from './leidenfrost-gate.factory';

/** Builds the boiling-curve service with real property services. */
export function boilingCurve(): BoilingCurveService {
  const fluid = new CompoundFluidPropsService(new GasPropertiesService(), new TransportService());
  const metals = new MetalThermalService();
  const props = new LeidenfrostPropsService(fluid, metals);
  const boilingProps = new BoilingPropsService(fluid);
  const chfFilm = new ChfFilmService(fluid);
  const chf = new ChfService(chfFilm);
  return new BoilingCurveService(new BoilingCurveModelService(
    leidenfrostGate(fluid, metals),
    new LeidenfrostImmersionService(props, new LeidenfrostClassicalService(props)),
    props,
    boilingProps,
    chf,
    chfFilm,
    new PoolBoilingRangeService(chf, new PoolBoilingFilmService(fluid)),
  ), new BoilingConvectionService(boilingProps));
}
