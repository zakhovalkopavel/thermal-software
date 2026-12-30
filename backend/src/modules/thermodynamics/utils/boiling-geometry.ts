import { FlowGeometry } from '../enums/flow-geometry.enum';
import { GeometryDimsDto } from '../dto/geometry/geometry-dims.dto';
import { ChannelGeometryHelper } from './channel-geometry';
import { FilmBoilingProps } from '../types/film-boiling-props.type';
import { PoolBoilingProps } from '../types/pool-boiling-props.type';

/**
 * Boiling geometry helpers — detection and characteristic length.
 * Stateless.
 */
export class BoilingGeometry {
  static isPoolBoiling(geometry: FlowGeometry): boolean {
    return geometry === FlowGeometry.POOL_BOILING;
  }

  static isFilmBoiling(geometry: FlowGeometry): boolean {
    return geometry === FlowGeometry.FILM_BOILING_HORIZONTAL_CYLINDER
      || geometry === FlowGeometry.FILM_BOILING_SPHERE
      || geometry === FlowGeometry.FILM_BOILING_VERTICAL_PLATE
      || geometry === FlowGeometry.FILM_BOILING_HORIZONTAL_PLATE;
  }

  static isBoiling(geometry: FlowGeometry): boolean {
    return BoilingGeometry.isPoolBoiling(geometry) || BoilingGeometry.isFilmBoiling(geometry);
  }

  static characteristicLength(
    geometry: FlowGeometry,
    dims: GeometryDimsDto,
    pool?: PoolBoilingProps,
  ): number {
    if (pool) return pool.capillaryLength_m;
    return ChannelGeometryHelper.characteristicLength(geometry, dims);
  }

  static filmLength(
    geometry: FlowGeometry,
    dims: GeometryDimsDto,
    film?: FilmBoilingProps,
  ): number {
    if (geometry === FlowGeometry.FILM_BOILING_HORIZONTAL_PLATE && film?.sigma) {
      const denom = film.g_m_s2 * (film.rho_l - film.rho_v);
      if (denom > 0) return Math.sqrt(film.sigma / denom);
    }
    return ChannelGeometryHelper.characteristicLength(geometry, dims);
  }

  static transportFromPool(pool: PoolBoilingProps): {
    mu: number; Cp: number; lambda: number; rho: number; nu: number;
  } {
    return {
      mu: pool.mu_l,
      Cp: pool.Cp_l,
      lambda: pool.lambda_l,
      rho: pool.rho_l,
      nu: pool.mu_l / pool.rho_l,
    };
  }

  static transportFromFilm(film: FilmBoilingProps): {
    mu: number; Cp: number; lambda: number; rho: number; nu: number;
  } {
    return {
      mu: film.mu_v,
      Cp: film.Cp_v,
      lambda: film.lambda_v,
      rho: film.rho_v,
      nu: film.mu_v / film.rho_v,
    };
  }
}
