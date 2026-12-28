/**
 * Enum of all named heat-transfer correlations available in the system.
 *
 * Each value is the stable string key used in API inputs/outputs and
 * correlation-validity tables.  Using an enum (rather than a plain string
 * union type) lets call-sites use `CorrelationName.gnielinski` instead of
 * the raw string `'gnielinski'`, giving compile-time safety and IDE
 * auto-complete.
 *
 * Convention: never rename or remove an existing member — downstream data
 * (saved reports, test fixtures) depend on value stability.
 */
export enum CorrelationName {
  // ── Pipe / duct internal flow ─────────────────────────────────────────
  Mills                    = 'mills',
  SiederTateLaminar        = 'sieder_tate_laminar',
  FullyDevelopedUniformT   = 'fully_developed_uniform_T',
  FullyDevelopedUniformQ   = 'fully_developed_uniform_q',
  Transitional             = 'transitional',
  GnielinskiTurbulent      = 'gnielinski_turbulent',
  Gnielinski               = 'gnielinski',
  GnielinskiV2             = 'gnielinski_v2',
  DittusBoelter            = 'dittus_boelter',
  SiederTateTurbulent      = 'sieder_tate_turbulent',
  Mikheev                  = 'mikheev',
  Petukhov                 = 'petukhov',
  WhitakerPipe             = 'whitaker_pipe',
  SebanMcLaughlin          = 'seban_mclaughlin',
  VdiG3Coil                = 'vdi_g3_coil',
  WebbEckertGoldstein      = 'webb_eckert_goldstein',
  IsachenkoRoughness       = 'isachenko_roughness',
  DuctLaminarDeveloped     = 'duct_laminar_developed',
  NotterSleicher           = 'notter_sleicher',
  ManlapazChurchill        = 'manlapaz_churchill',
  BhattiShahRough          = 'bhatti_shah_rough',
  DuctLaminarEntry         = 'duct_laminar_entry',
  ChurchillDuctAllRegime   = 'churchill_duct_all_regime',

  // ── Flat plate external flow ──────────────────────────────────────────
  FlatPlateLaminar         = 'flat_plate_laminar',
  FlatPlateTurbulent       = 'flat_plate_turbulent',
  FlatPlateMixed           = 'flat_plate_mixed',
  ChurchillOzoe            = 'churchill_ozoe',
  WhitakerFlatPlate        = 'whitaker_flat_plate',

  // ── External cylinder crossflow ───────────────────────────────────────
  ChurchillBernstein       = 'churchill_bernstein',
  Hilpert                  = 'hilpert',
  WhitakerCylinder         = 'whitaker_cylinder',

  // ── External sphere ───────────────────────────────────────────────────
  SphereRanzMarshall       = 'sphere_ranz_marshall',
  SphereDiffusion          = 'sphere_diffusion',
  WhitakerSphere           = 'whitaker_sphere',

  // ── Tube banks ────────────────────────────────────────────────────────
  Zukauskas                = 'zukauskas',
  WhitakerTubeBank         = 'whitaker_tube_bank',

  // ── Natural convection ────────────────────────────────────────────────
  ChurchillChu             = 'churchill_chu',
  ChurchillChuLaminar      = 'churchill_chu_laminar',
  ChurchillChuAllRa        = 'churchill_chu_all_ra',
  Morgan                   = 'morgan',
  ChurchillChuHorizontal   = 'churchill_chu_horizontal',
  McAdamsHotUp             = 'mcadams_hot_up',
  McAdamsHotDown           = 'mcadams_hot_down',
  ChurchillInclined        = 'churchill_inclined',
  ChurchillSphereNatural   = 'churchill_sphere_natural',
  RaithbyHollandsCylinders = 'raithby_hollands_cylinders',
  RaithbyHollandsSpheres   = 'raithby_hollands_spheres',
  Hollands                 = 'hollands',
  GlobeDropkin             = 'globe_dropkin',
  MacGregorEmery           = 'macgregor_emery',
  MixedPowerSum            = 'mixed_power_sum',
  RaithbyHollandsVerticalPlate = 'raithby_hollands_vertical_plate',
  RaithbyHollandsHotUp     = 'raithby_hollands_hot_up',
  RaithbyHollandsHotDown   = 'raithby_hollands_hot_down',
  RaithbyHollandsHorizontalCylinder = 'raithby_hollands_horizontal_cylinder',
  RaithbyHollandsVerticalCylinder = 'raithby_hollands_vertical_cylinder',
  VerticalCavityGases      = 'vertical_cavity_gases',
  VerticalCavityLiquids    = 'vertical_cavity_liquids',
  HollandsPrandtl          = 'hollands_prandtl',
  InclinedCavity           = 'inclined_cavity',

  // ── Packed beds ───────────────────────────────────────────────────────
  Gunn                     = 'gunn',
  WakaoFunazkri            = 'wakao_funazkri',
  WhitakerPackedBed        = 'whitaker_packed_bed',
  VdiG9PackedBed           = 'vdi_g9_packed_bed',
  MolerusFluidized         = 'molerus_fluidized',
  VdiM5GasFluidized        = 'vdi_m5_gas_fluidized',
  VdiM5LiquidFluidized     = 'vdi_m5_liquid_fluidized',

  // ── Flow boiling ─────────────────────────────────────────────────────
  GungorWinterton          = 'gungor_winterton',
  KandlikarFlowBoiling     = 'kandlikar_flow_boiling',

  // ── Condensation ─────────────────────────────────────────────────────
  NusseltCondensation      = 'nusselt_condensation',
  /** Incropera §10.8 Eq. 10.38 — Nu* = 1.47·Re_δ^(-1/3) (wave-free). */
  NusseltCondensationWaveFree = 'nusselt_condensation_wave_free',
  /** @deprecated Invalid migration stub — not offered; use labuntsov_condensation. */
  ChenCondensation         = 'chen_condensation',
  KutateladzeCondensation  = 'kutateladze_condensation',
  LabuntsovCondensation    = 'labuntsov_condensation',
  NusseltCondensationSphereRohsenow = 'nusselt_condensation_sphere_rohsenow',
  ShahCondensation         = 'shah_condensation',
  JasterKoskyCondensation  = 'jaster_kosky_condensation',
  NusseltCondensationBundle = 'nusselt_condensation_bundle',
  BeattyKatzCondensation   = 'beatty_katz_condensation',

  // ── Pool / nucleate boiling ──────────────────────────────────────────
  Rohsenow                 = 'rohsenow',
  TolubinskyKobasko        = 'tolubinsky_kobasko',
  Cooper                   = 'cooper',
  StephanAbdelsalam        = 'stephan_abdelsalam',
  GorenfloPool             = 'gorenflo_pool',

  // ── Film boiling ─────────────────────────────────────────────────────
  BromleyFilmCylinder      = 'bromley_film_cylinder',
  BromleyFilmSphere        = 'bromley_film_sphere',
  IsachenkoFilmVertical    = 'isachenko_film_vertical',
  BerensonFilmPlate        = 'berenson_film_plate',
  HsuWestwaterFilmVertical = 'hsu_westwater_film_vertical',

  // ── Rotating surfaces ─────────────────────────────────────────────────
  DorfmanDisk              = 'dorfman_disk',
  BjorklundKays            = 'bjorklund_kays',

  // ── Impinging jets ────────────────────────────────────────────────────
  MartinJetSingle          = 'martin_jet_single',
  MartinJetArray           = 'martin_jet_array',

  // ── Other external geometries ─────────────────────────────────────────
  EllipticalCylinderOwen   = 'elliptical_cylinder_owen',
  ConeYuge                 = 'cone_yuge',
}

