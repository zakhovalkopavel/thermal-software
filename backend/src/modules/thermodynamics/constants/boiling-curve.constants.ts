/**
 * Boiling curve through the peak flux and the film-boiling minimum.
 * Origin of every value: docs/plans/HTC_TRANSITION_BOILING_APPROACH.md, sections 2-6.
 */
export const BOILING_CURVE = {
  /** Fitted on `PetersonBajorek2002` Fig. 5, AISI 316. */
  steelShape: { p: 2.92, n: 1.58, r: 0.4 },
  /** Nucleate branch fitted on the 20 °C steel tests; p kept from the boiling-bath fit. */
  steelColdShape: { p: 2.92, n: 1.15, r: 0.86 },
  /** Slope from Rohsenow; r fitted on `BuiDhir1985`. */
  copperShape: { p: 1, n: 3, r: 0.86 },
  /** Bath colder than this is treated as a cold bath [K]. */
  saturatedBelow_K: 2.5,
  /** Full wetting of steel in a cold bath [deg]. */
  fullWettingAngle_deg: 0,
  /** Larger sphere of `DhirPurohit1978` [m], used when the wall has no diameter. */
  filmLength_m: 0.0254,
  /** `DhirPurohit1978` (36), (37), p. 61. */
  filmCoefficient: 0.8,
  filmLatentHeatCoefficient: 0.68,
  bathCoefficient: 0.9,
  quarterPower: 0.25,
  /** Advancing contact angles, `RamilisonLienhard1987` Table 2 [deg]. */
  contactAngle_deg: {
    acetone: 42.5,
    Pentane: 40,
    benzene: 40,
    '1,1,2-trichlorotrifluoroethane': 45,
  } as Readonly<Record<string, number>>,
  /** Mean of the four measured liquids, used for a liquid without a measurement [deg]. */
  otherContactAngle_deg: 42,
  cryogenContactAngle_deg: 0,
  /** Plate length of the natural-convection formula [m]; long enough for h not to depend on it. */
  convectionPlateLength_m: 0.3,
  /** The convecting liquid is evaluated at least this far below saturation [K]. */
  convectionBelowSaturation_K: 1,
  /** Smallest superheat searched for the start of boiling [K]. */
  lowestOnset_K: 0.01,
  /** Share of the sampled points below saturation when the bath is subcooled. */
  convectionShare: 0.25,
  onsetMethod: 'convection-nucleate-crossing',
  defaultPoints: 120,
  minPoints: 10,
  maxPoints: 500,
  /** First wall superheat of the sampled curve [K]. */
  firstSuperheat_K: 1,
  /** Sampled curve ends at this multiple of the superheat at point 2. */
  endRatio: 1.6,
  callerMethod: 'caller',
  rohsenowMethod: 'rohsenow-crossing',
  kalininPeakMethod: 'kalinin-1987-peak',
  /** `ChfService`: Lienhard–Dhir with the Ivey–Morris subcooling factor. */
  peakFluxMethod: 'lienhard-dhir',
  /** `KalininPeakFlux`: Kalinin 1987 (60) on a vertical copper plate in boiling water. */
  kalininPeakFluxMethod: 'kalinin-1987-flux',
  /** `DhirPurohitFilm` (35) at the film-boiling minimum. */
  minimumFluxMethod: 'dhir-purohit',
  /** `ChfService` minimum flux, used by the hint when no curve is formed. */
  chfMinimumMethod: 'berenson',
  /** `PoolBoilingRangeService` wall where Auto Rohsenow flux equals the peak flux. */
  rohsenowWallMethod: 'rohsenow-chf-wall',
  pointsCrossed: 'The film-boiling minimum is not hotter than the peak flux for these inputs. No curve is formed.',
  assumedAngle: 'No measured contact angle for this liquid; 42° is assumed.',
  otherWallShape: 'The curve shape was fitted on steel and copper; the copper shape is used for this wall.',
  roughWall: 'Rough walls reach the peak flux at a 2 to 3 times smaller superheat. Enter a measured peak superheat.',
  missingVapour: 'Film-boiling properties are missing for the vapour of this liquid.',
  missingConvection: 'Liquid properties for convection below boiling are missing; the curve starts at nucleate boiling.',
  missingBath: 'Bath properties are missing for this subcooled liquid.',
} as const;
