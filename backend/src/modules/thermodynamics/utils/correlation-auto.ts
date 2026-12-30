import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { CorrelationName } from '../enums/correlation-name.enum';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { FlowRegime } from '../types/flow-regime.type';
import { CONDENSATION } from '../constants/condensation.constants';
import { NOTTER_SLEICHER } from '../constants/notter-sleicher.constants';
import { FluidPhase } from '../enums/fluid-phase.enum';

/**
 * Auto correlation selection. Unsourced geometries throw instead of falling through.
 * Stateless.
 */
export class CorrelationAuto {
  static best(
    geo: FlowGeometry,
    Re: number,
    regime: FlowRegime,
    params: DimensionlessInputDto,
    Re_delta = 0,
    Pr?: number,
  ): CorrelationName {
    switch (geo) {
      case FlowGeometry.PIPE_CIRCULAR:
        if (regime === FlowRegime.NATURAL) return CorrelationName.ChurchillChu;
        if (regime === FlowRegime.LAMINAR) return CorrelationName.Mills;
        if (Re < 3000) return CorrelationName.GnielinskiTurbulent;
        if (
          Pr !== undefined
          && Pr > NOTTER_SLEICHER.prMin
          && Pr < NOTTER_SLEICHER.prMax
          && Re > NOTTER_SLEICHER.reMin
          && Re < NOTTER_SLEICHER.reMax
        ) {
          return CorrelationName.NotterSleicher;
        }
        return CorrelationName.Gnielinski;
      case FlowGeometry.DUCT_SQUARE:
      case FlowGeometry.DUCT_RECTANGULAR:
      case FlowGeometry.DUCT_TRIANGULAR:
      case FlowGeometry.PIPE_ANNULUS:
      case FlowGeometry.PARALLEL_PLATES:
        if (regime === FlowRegime.NATURAL) return CorrelationName.ChurchillChu;
        if (regime === FlowRegime.LAMINAR) return CorrelationName.DuctLaminarDeveloped;
        if (Re < 3000) return CorrelationName.GnielinskiTurbulent;
        return CorrelationName.Gnielinski;
      case FlowGeometry.DUCT_ELLIPTICAL:
        if (regime === FlowRegime.NATURAL) return CorrelationName.ChurchillChu;
        if (regime === FlowRegime.LAMINAR) {
          throw new Error(`${geo} laminar Auto is refused: the handbook prints no closed Nu.`);
        }
        if (Re < 3000) return CorrelationName.GnielinskiTurbulent;
        return CorrelationName.Gnielinski;
      case FlowGeometry.DUCT_TRIANGULAR_SCALENE:
      case FlowGeometry.DUCT_TRAPEZOIDAL:
        if (regime === FlowRegime.NATURAL) return CorrelationName.ChurchillChu;
        if (regime === FlowRegime.LAMINAR) return CorrelationName.Mills;
        if (Re < 3000) return CorrelationName.GnielinskiTurbulent;
        return CorrelationName.Gnielinski;
      case FlowGeometry.CYLINDER_CROSSFLOW:
        return CorrelationName.ChurchillBernstein;
      case FlowGeometry.SPHERE_FORCED:
        if (params.isDiffusion) {
          throw new Error('SPHERE_FORCED Auto is refused when isDiffusion is set.');
        }
        return CorrelationName.SphereRanzMarshall;
      case FlowGeometry.FLAT_PLATE:
      case FlowGeometry.FLAT_PLATE_ROUGH:
        return Re <= 5e5 ? CorrelationName.FlatPlateLaminar : CorrelationName.FlatPlateMixed;
      case FlowGeometry.TUBE_BANK_INLINE:
      case FlowGeometry.TUBE_BANK_STAGGERED:
        return CorrelationName.Zukauskas;
      case FlowGeometry.VERTICAL_PLATE:
      case FlowGeometry.VERTICAL_CYLINDER:
        return CorrelationName.ChurchillChu;
      case FlowGeometry.HORIZONTAL_CYLINDER:
        return CorrelationName.Morgan;
      case FlowGeometry.HORIZONTAL_PLATE_HOT_UP:
        return CorrelationName.McAdamsHotUp;
      case FlowGeometry.HORIZONTAL_PLATE_HOT_DOWN:
        return CorrelationName.McAdamsHotDown;
      case FlowGeometry.INCLINED_PLATE:
        return CorrelationName.ChurchillInclined;
      case FlowGeometry.SPHERE_NATURAL:
        return CorrelationName.ChurchillSphereNatural;
      case FlowGeometry.CONCENTRIC_CYLINDERS:
        return CorrelationName.RaithbyHollandsCylinders;
      case FlowGeometry.CONCENTRIC_SPHERES:
        return CorrelationName.RaithbyHollandsSpheres;
      case FlowGeometry.HORIZONTAL_CAVITY:
        return CorrelationName.Hollands;
      case FlowGeometry.VERTICAL_CAVITY:
        return CorrelationName.MacGregorEmery;
      case FlowGeometry.INCLINED_CAVITY:
        return CorrelationName.InclinedCavity;
      case FlowGeometry.MIXED_PIPE_VERTICAL:
      case FlowGeometry.MIXED_PLATE_VERTICAL:
        return CorrelationName.MixedPowerSum;
      case FlowGeometry.PACKED_BED:
      case FlowGeometry.PACKED_BED_CYLINDER:
        return CorrelationName.VdiG9PackedBed;
      case FlowGeometry.HELICAL_COIL:
        return CorrelationName.VdiG3Coil;
      case FlowGeometry.CORRUGATED_PIPE:
      case FlowGeometry.RIBBED_CHANNEL:
        throw new Error(`${geo} Auto is refused: no sourced default Nusselt correlation.`);
      case FlowGeometry.ELLIPTICAL_CYLINDER:
        throw new Error('ELLIPTICAL_CYLINDER Auto is refused: Table 7.3 prints no ellipse row.');
      case FlowGeometry.CONE_CROSSFLOW:
        throw new Error('CONE_CROSSFLOW Auto is refused: cone Nu is unsourced.');
      case FlowGeometry.CONDENSATION_VERTICAL_PLATE:
        if (Re_delta > CONDENSATION.turbulentReMin) return CorrelationName.LabuntsovCondensation;
        if (Re_delta > CONDENSATION.waveFreeReMax) return CorrelationName.KutateladzeCondensation;
        return CorrelationName.NusseltCondensation;
      case FlowGeometry.CONDENSATION_HORIZONTAL_TUBE:
      case FlowGeometry.CONDENSATION_SPHERE:
        return CorrelationName.NusseltCondensation;
      case FlowGeometry.CONDENSATION_HORIZONTAL_TUBE_BUNDLE:
        return CorrelationName.NusseltCondensationBundle;
      case FlowGeometry.CONDENSATION_FINNED_TUBE:
        return CorrelationName.BeattyKatzCondensation;
      case FlowGeometry.CONDENSATION_IN_TUBE:
        return CorrelationName.ShahCondensation;
      case FlowGeometry.POOL_BOILING:
        return CorrelationName.Rohsenow;
      case FlowGeometry.FILM_BOILING_HORIZONTAL_CYLINDER:
        return CorrelationName.BromleyFilmCylinder;
      case FlowGeometry.FILM_BOILING_SPHERE:
        return CorrelationName.BromleyFilmSphere;
      case FlowGeometry.FILM_BOILING_VERTICAL_PLATE:
        return CorrelationName.IsachenkoFilmVertical;
      case FlowGeometry.FILM_BOILING_HORIZONTAL_PLATE:
        return CorrelationName.BerensonFilmPlate;
      case FlowGeometry.ROTATING_DISK:
        throw new Error('ROTATING_DISK Auto is refused: Problem 6.16 is not a Nu correlation.');
      case FlowGeometry.ROTATING_CYLINDER:
        throw new Error('ROTATING_CYLINDER Auto is refused: Problem 9.62 is a shaft, API geometry is concentric.');
      case FlowGeometry.IMPINGING_JET_SINGLE:
        return CorrelationName.MartinJetSingle;
      case FlowGeometry.IMPINGING_JET_ARRAY:
        return CorrelationName.MartinJetArray;
      case FlowGeometry.FLUIDIZED_BED:
        return params.phase === FluidPhase.Liquid
          ? CorrelationName.VdiM5LiquidFluidized
          : CorrelationName.MolerusFluidized;
      case FlowGeometry.FLOW_BOILING_IN_TUBE:
        return CorrelationName.GungorWinterton;
      default:
        throw new Error(`No Auto correlation for geometry ${geo}.`);
    }
  }
}
