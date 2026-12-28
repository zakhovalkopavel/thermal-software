import { CorrelationName } from '../enums/correlation-name.enum';
import { FluidizedBedProps } from '../types/fluidized-bed-props.type';
import { MolerusNusselt } from './molerus-nusselt';
import { VdiM5GasFluidizedNusselt } from './vdi-m5-gas-fluidized-nusselt';
import { VdiM5LiquidFluidizedNusselt } from './vdi-m5-liquid-fluidized-nusselt';

/** Wall-to-bed Nu for the fluidized-bed keys. Stateless. */
export class FluidizedBedCorrelations {
  static nusselt(corr: CorrelationName, props: FluidizedBedProps): number | undefined {
    if (corr === CorrelationName.MolerusFluidized) return MolerusNusselt.nusselt(props);
    if (corr === CorrelationName.VdiM5GasFluidized) return VdiM5GasFluidizedNusselt.nusselt(props);
    if (corr === CorrelationName.VdiM5LiquidFluidized) {
      return VdiM5LiquidFluidizedNusselt.nusselt(props);
    }
    return undefined;
  }
}
