import { KALININ_PEAK_FLUX } from '../../../../src/modules/thermodynamics/constants/kalinin-peak-flux.constants';
import { ChfGeometry } from '../../../../src/modules/thermodynamics/enums/chf-geometry.enum';
import { FluidPhase } from '../../../../src/modules/thermodynamics/enums/fluid-phase.enum';
import { ChfFilmService } from '../../../../src/modules/thermodynamics/services/chf-film.service';
import { CompoundFluidPropsService } from '../../../../src/modules/thermodynamics/services/compound-fluid-props.service';
import { GasPropertiesService } from '../../../../src/modules/thermodynamics/services/gas-properties.service';
import { TransportService } from '../../../../src/modules/thermodynamics/services/transport.service';
import { KalininPeakFlux } from '../../../../src/modules/thermodynamics/utils/kalinin-peak-flux';

describe('KalininPeakFlux', () => {
  const film = new ChfFilmService(
    new CompoundFluidPropsService(new GasPropertiesService(), new TransportService()),
  );
  const props = film.resolve({
    geometry: ChfGeometry.LargePlate,
    compoundId: 'water',
    phase: FluidPhase.Liquid,
    T_sat_K: 373.15,
    P_Pa: 101325,
  });

  it('gives about 0.84 MW/m² on a vertical wall in boiling water', () => {
    const q = KalininPeakFlux.flux(props, 0, KALININ_PEAK_FLUX.verticalAngle_deg);
    expect(q! / 1e6).toBeCloseTo(0.84, 1);
  });

  it('is lower on a vertical wall than on a face-up plate', () => {
    const vertical = KalininPeakFlux.flux(props, 0, KALININ_PEAK_FLUX.verticalAngle_deg)!;
    const faceUp = KalininPeakFlux.flux(props, 0, 0)!;
    expect(vertical).toBeLessThan(faceUp);
    expect(vertical / faceUp).toBeCloseTo(Math.sqrt(1 - 90 / 190), 6);
  });

  it('raises the flux when the bath is subcooled', () => {
    const saturated = KalininPeakFlux.flux(props, 0, KALININ_PEAK_FLUX.verticalAngle_deg)!;
    expect(KalininPeakFlux.flux(props, 20, KALININ_PEAK_FLUX.verticalAngle_deg)!).toBeGreaterThan(saturated);
  });

  it('returns no flux when the inclination is outside the printed range', () => {
    expect(KalininPeakFlux.flux(props, 0, 190)).toBeUndefined();
  });
});
