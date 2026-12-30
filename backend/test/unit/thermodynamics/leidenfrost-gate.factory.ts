import { MetalThermalService } from '../../../src/modules/metals/services/metal-thermal.service';
import { AhmadMinimumFilmService } from '../../../src/modules/thermodynamics/services/ahmad-minimum-film.service';
import { CompoundFluidPropsService } from '../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { GasPropertiesService } from '../../../src/modules/thermodynamics/services/gas-properties.service';
import { LeidenfrostClassicalService } from '../../../src/modules/thermodynamics/services/leidenfrost-classical.service';
import { LeidenfrostGateService } from '../../../src/modules/thermodynamics/services/leidenfrost-gate.service';
import { LeidenfrostImmersionService } from '../../../src/modules/thermodynamics/services/leidenfrost-immersion.service';
import { LeidenfrostMethodService } from '../../../src/modules/thermodynamics/services/leidenfrost-method.service';
import { LeidenfrostPropsService } from '../../../src/modules/thermodynamics/services/leidenfrost-props.service';
import { MinimumFilmCheckService } from '../../../src/modules/thermodynamics/services/minimum-film-check.service';
import { TransportService } from '../../../src/modules/thermodynamics/services/transport.service';

/** Builds a Leidenfrost gate with the method services used by unit tests. */
export function leidenfrostGate(
  fluid: CompoundFluidPropsService = new CompoundFluidPropsService(
    new GasPropertiesService(),
    new TransportService(),
  ),
  metals: MetalThermalService = new MetalThermalService(),
): LeidenfrostGateService {
  const props = new LeidenfrostPropsService(fluid, metals);
  const classical = new LeidenfrostClassicalService(props);
  const methods = new LeidenfrostMethodService(
    props,
    new MinimumFilmCheckService(props, fluid),
    classical,
    new AhmadMinimumFilmService(props, fluid),
    new LeidenfrostImmersionService(props, classical),
  );
  return new LeidenfrostGateService(props, methods, classical);
}
