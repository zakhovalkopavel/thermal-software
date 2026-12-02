/**
 * Glass viscosity model identifiers — valid published models only.
 */
export enum ViscosityModel {
  /** Lakatos (1976) isokom regression → 3-point VTF fit.
   *  Valid for soda-lime-silica and near-variants (SiO₂ 60–77%, Na₂O 10–17%).
   *  σ ≈ 3–5 °C on isokom temperatures. */
  LAKATOS_1976 = 'LAKATOS_1976',

  /** Fluegel (2007) global polynomial regression → 3-point VTF fit.
   *  Valid for broad silicate oxide glass space (SiO₂ 43–89 mol%, ~56 components).
   *  Also covers low-fluorine oxide-fluoride glasses (F ≤ 10.31 mol%).
   *  SE ≈ 9–17 °C per isokom level. */
  FLUEGEL_2007 = 'FLUEGEL_2007',

  /** Hetherington et al. (1964) two-parameter Arrhenius for pure fused silica.
   *  log₁₀(η [Pa·s]) = −3.905 + 31400/T_K.  Valid only for SiO₂ > 99 wt%. */
  HETHERINGTON_1964 = 'HETHERINGTON_1964',

  /** Iida model (Iida & Guthrie 1988; coefficients from Mills/NPL 2011 and Slag Atlas).
   *  Modified Weymann-Frenkel: η = A · η₀ · exp(E / B_i*)
   *  Uses modified basicity index B_i* with dynamic Al₂O₃ amphoteric treatment.
   *  Valid for: industrial mixed slags (BF, BOF, LF), CaF₂ ≤ 8 mol%, T = 1300–1800 °C, above liquidus.
   *  NOT for glasses below liquidus — no softening/annealing points.
   *  Preferred over Nakamoto when Al₂O₃ > 15% and CaF₂ < 8 mol%. */
  IIDA = 'IIDA',

  /** Nakamoto et al. structural α model (ISIJ Int. 47(10):1409–1415, 2007;
   *  CaF₂ extension ISIJ Int. 49(3):343–348, 2009).
   *  η = A · exp(E_V / RT) with fixed A = 4.80×10⁻⁸ Pa·s;
   *  E_V from α-weighted NBO+FO / Al–BO fractions (Susa-style).
   *  Valid for: aluminosilicate slags; CaF₂ path needs CaO ≥ CaF₂ after F→CaF₂ remap;
   *  T = 1100–2100 °C (2007 Table 1 envelope), above liquidus.
   *  Preferred over Iida when CaF₂ > 8 mol% or fluoride is the primary flux.
   *  NOT for glasses below liquidus — no softening/annealing points. */
  NAKAMOTO_2007 = 'NAKAMOTO_2007',

  /** Composition is outside every supported model.
   *  Applies to: pure fluoride glass (ZBLAN-type — no reliable published regression),
   *  slags outside Iida/Nakamoto valid ranges, and any other unsupported system.
   *  Service returns NOT_SUPPORTED error rather than a bogus number. */
  NOT_SUPPORTED = 'NOT_SUPPORTED',
}
