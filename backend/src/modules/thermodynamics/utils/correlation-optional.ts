import { DimensionlessInputDto } from '../dto/dimensionless/dimensionless-input.dto';
import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';
import { ResolvedDimensionlessPropsDto } from '../dto/dimensionless/resolved-dimensionless-props.dto';
import { CorrelationName } from '../enums/correlation-name.enum';
import { FlowGeometry } from '../enums/flow-geometry.enum';
import { BhattiShahRough } from './bhatti-shah-rough';
import { BundleCondensation } from './bundle-condensation';
import { ChurchillDuctNusselt } from './churchill-duct-nusselt';
import { ChannelGeometryHelper } from './channel-geometry';
import { DuctLaminarEntry } from './duct-laminar-entry';
import { EnclosureNusselt } from './enclosure-nusselt';
import { ManlapazChurchill } from './manlapaz-churchill';
import { NotterSleicher } from './notter-sleicher';
import { RaithbyHollandsExternal } from './raithby-hollands-external';

const OPTIONAL = new Set<CorrelationName>([
  CorrelationName.NotterSleicher,
  CorrelationName.ManlapazChurchill,
  CorrelationName.BhattiShahRough,
  CorrelationName.DuctLaminarEntry,
  CorrelationName.ChurchillDuctAllRegime,
  CorrelationName.RaithbyHollandsVerticalPlate,
  CorrelationName.RaithbyHollandsHotUp,
  CorrelationName.RaithbyHollandsHotDown,
  CorrelationName.RaithbyHollandsHorizontalCylinder,
  CorrelationName.RaithbyHollandsVerticalCylinder,
  CorrelationName.VerticalCavityGases,
  CorrelationName.VerticalCavityLiquids,
  CorrelationName.HollandsPrandtl,
  CorrelationName.InclinedCavity,
  CorrelationName.NusseltCondensationBundle,
  CorrelationName.BeattyKatzCondensation,
]);

/** Routes the Rohsenow optional keys. Stateless. */
export class CorrelationOptional {
  static handles(corr: CorrelationName): boolean {
    return OPTIONAL.has(corr);
  }

  static nusselt(
    corr: CorrelationName,
    resolved: ResolvedDimensionlessPropsDto,
    params: DimensionlessInputDto,
  ): number {
    const dims = (params.dimensions ?? {}) as GeometryDimsDto;
    const { Re, Pr, Ra } = resolved;
    switch (corr) {
      case CorrelationName.NotterSleicher:
        return NotterSleicher.nusselt(Re, Pr, params.wallCondition);
      case CorrelationName.ManlapazChurchill:
        return ManlapazChurchill.nusselt(Re, Pr, dims, params.wallCondition);
      case CorrelationName.BhattiShahRough:
        return BhattiShahRough.nusselt(Re, Pr, dims);
      case CorrelationName.DuctLaminarEntry:
        return DuctLaminarEntry.nusselt(params.geometry, Re, Pr, dims, params.wallCondition);
      case CorrelationName.ChurchillDuctAllRegime:
        return ChurchillDuctNusselt.nusselt(params.geometry, Re, Pr, dims, params.wallCondition);
      case CorrelationName.RaithbyHollandsVerticalPlate:
        return RaithbyHollandsExternal.verticalPlate(Ra, Pr);
      case CorrelationName.RaithbyHollandsHotUp:
        return RaithbyHollandsExternal.hotUp(Ra, Pr);
      case CorrelationName.RaithbyHollandsHotDown:
        return RaithbyHollandsExternal.hotDown(Ra, Pr);
      case CorrelationName.RaithbyHollandsHorizontalCylinder:
        return RaithbyHollandsExternal.horizontalCylinder(Ra, Pr);
      case CorrelationName.RaithbyHollandsVerticalCylinder:
        return RaithbyHollandsExternal.verticalCylinder(Ra, Pr, dims);
      case CorrelationName.VerticalCavityGases:
        return EnclosureNusselt.verticalGases(Ra, Pr, dims);
      case CorrelationName.VerticalCavityLiquids:
        return EnclosureNusselt.verticalLiquids(Ra, Pr, dims);
      case CorrelationName.HollandsPrandtl:
        return EnclosureNusselt.hollandsPrandtl(Ra, Pr);
      case CorrelationName.InclinedCavity:
        return EnclosureNusselt.inclined(Ra, Pr, dims);
      case CorrelationName.NusseltCondensationBundle: {
        const film = resolved.condensationFilm;
        if (!film) throw new Error('nusselt_condensation_bundle requires condensation film props');
        return BundleCondensation.tubeBundle(
          film,
          ChannelGeometryHelper.characteristicLength(FlowGeometry.CONDENSATION_HORIZONTAL_TUBE, dims),
          dims.N_L,
        );
      }
      case CorrelationName.BeattyKatzCondensation: {
        const film = resolved.condensationFilm;
        if (!film) throw new Error('beatty_katz_condensation requires condensation film props');
        return BundleCondensation.finned(
          film, dims, params.condensation?.eta_f, params.condensation?.lambda_f,
        );
      }
      default:
        throw new Error(`Unknown optional correlation: ${corr}`);
    }
  }
}
