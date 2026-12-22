# Literature References

**Scope:** All thermophysical data, equation coefficients, and transport property correlations
used in compound data files and equation implementations.

**Usage:** Every `EquationValue` in a compound data file must carry a `ref` field set to the
corresponding `RefKey` enum value (see `enum/ref-key.enum.ts`), plus a `page` field where applicable.
The keys and metadata come from one file, `shared/references/references.json` (see [Adding a New Reference](#adding-a-new-reference)).

```typescript
// Example usage in a compound data file (TypeScript):
import { RefKey } from '../../dto/ref-key.dto';

{
  type: EquationTypeDto.quadratic,
  ref: RefKey.Incropera,  // ← enum value, NOT a raw number
  page: 839,
  vars: { a: 0.00309, b: 7.5930e-5, c: -1.1014e-8 },
  min: 78, max: 1500,
}
```

### Python usage

In Python, references are cited via a `Refs:` line in the **module / class / function docstring**.
For runtime lookups, import `RefKey` from the `references` package (a mirror of the TypeScript enum).

```python
# Module-level citation — in the module docstring:
"""
nasa_thermo.writers — JSON serialisation for NASA species dicts.

Refs: docs/REFERENCES.md  [8] NASA7, [9] Burcat2005, [23] NASA9
"""

# Class-level citation:
@dataclass
class Nasa9Equation:
    """NASA-9 multi-range polynomial equation.

    Refs: docs/REFERENCES.md  [9] Burcat2005, [23] NASA9
    """

# Runtime lookup using RefKey identifiers:
from references import RefKey, REFERENCES_META

#   Refs: RefKey.NASA7, RefKey.Burcat2005   ← use in docstrings

meta = REFERENCES_META[RefKey.NASA7]
print(meta['index'], meta['name'], meta.get('url'))
```

**Never** use raw numbers (`ref: 4`) or free-form strings — always use `RefKey` enum values.  
See [`docs/PYTHON_CODE_STANDARDS.md`](./PYTHON_CODE_STANDARDS.md) § 7 for the full Python citation convention.

---

## Reference List

<!-- references:start -->
<!-- AUTO-GENERATED from shared/references/references.json by scripts/generate_references.py — do not edit; run `make references-generate`. -->

| #  | Key (`RefKey`)   | Source |
|----|------------------|--------|
| 1  | `Szargut`        | Szargut, J. — *Termodynamika Techniczna* (Technical Thermodynamics). Wyd. Politechniki Śląskiej, multiple editions. Standard Cp polynomials (Maier–Kelley form: a + bT + d/T²). |
| 2  | `Incropera`      | Incropera, F.P.; DeWitt, D.P.; Bergman, T.L.; Lavine, A.S. — *Fundamentals of Heat and Mass Transfer*, 6th ed. Wiley, 2007. Thermal conductivity and viscosity tables/correlations. URL: https://booksite.elsevier.com/9780750683661/Appendix_C.pdf |
| 3  | `NBS1955`        | Hilsenrath, J. et al. — *Tables of Thermal Properties of Gases*. NBS Circular 564, 1955. URL: https://www.govinfo.gov/content/pkg/GOVPUB-C13-89baf9f9b4a43e5f25820bd51b0f3f11/pdf/GOVPUB-C13-89baf9f9b4a43e5f25820bd51b0f3f11.pdf |
| 4  | `Perry7`         | Perry, R.H.; Green, D.W. (eds.) — *Perry's Chemical Engineers' Handbook*, 7th ed. McGraw-Hill, 1997. DIPPR 107 Cp coefficients, proposed by Aly and Lee (Table 2-150), and polynomial Cp data. |
| 5  | `Borgnakke`      | Borgnakke, C.; Sonntag, R.E. — *Thermodynamic and Transport Properties*. Wiley, 1997. URL: https://engineering.wayne.edu/mechanical/pdfs/thermodynamic-_tables-updated.pdf |
| 6  | `Yaws1999`       | Yaws, C.L. — *Chemical Properties Handbook: Physical, Thermodynamic, Environmental, Transport, Safety, and Health Related Properties for Organic and Inorganic Chemicals*. McGraw-Hill, 1999. |
| 7  | `Poling5`        | Poling, B.E.; Prausnitz, J.M.; O'Connell, J.P. — *The Properties of Gases and Liquids*, **5th ed.** McGraw-Hill, 2000. Ideal-gas Cp databank; Lennard-Jones σ and ε/k from viscosity data (Appendix B). |
| 8  | `NASA7`          | McBride, B.J.; Zehe, M.J.; Gordon, S. — *NASA Glenn Coefficients for Calculating Thermodynamic Properties of Individual Species*. NASA TM-2002-211556, 2002. NASA-7 polynomial coefficients. |
| 9  | `Burcat2005`     | Burcat, A.; Ruscic, B. — *Third Millennium Ideal Gas and Condensed Phase Thermochemical Database for Combustion with Updates from Active Thermochemical Tables*. ANL-05/20, 2005. |
| 10 | `Lemmon2004`     | Lemmon, E.W.; Jacobsen, R.T. — *Viscosity and Thermal Conductivity Equations for Nitrogen, Oxygen, Argon, and Air*. International Journal of Thermophysics, 25(1), 2004. URL: https://trc.nist.gov/refprop/FAQ/NAO.PDF |
| 11 | `Barreiro2019`   | Barreiros, A. et al. — *Thermal conductivity of gases at atmospheric pressure*. Phys. Chem. Res., 2019. URL: https://www.physchemres.org/article_57774_2e932c91424b9180df6a5d3b309c8720.pdf |
| 12 | `Jones2019`      | Jones, J.M.; Mason, P.E.; Williams, A. — *A compilation of data on the radiant emissivity of some materials at high temperatures*. Journal of the Energy Institute, 92(3), pp. 523–534, 2019. ISSN 1743-9671. URL: https://eprints.whiterose.ac.uk/133266/7/emissivity%20manuscript%20revision%20%28final%29.pdf |
| 13 | `Sheindlin1974`  | Шейндлин А.Е. (ed.) — *Излучательные свойства твёрдых материалов. Справочник* (Emissive Properties of Solid Materials. Handbook). Energiya, Moscow, 1974. |
| 14 | `Bentz07`        | Bentz, D.P.; Prasad, K. — *Thermal Performance of Fire Resistive Materials I. Characterization with Respect to Thermal Performance Models*. NISTIR 7401, 2007. URL: https://www.researchgate.net/publication/241211063 |
| 15 | `NIST_Cryo`      | NIST Cryogenic Materials Properties Database. URL: https://trc.nist.gov/cryogenics/materials |
| 16 | `Perry9`         | Perry, R.H.; Green, D.W. (eds.) — *Perry's Chemical Engineers' Handbook*, 9th ed. McGraw-Hill, 2019. DIPPR transport correlations (Eq. 102); Table 2-95 (pp. 2-167–2-173) ideal-gas ΔHf, ΔGf at 298.15 K (DIPPR 801, 2016). |
| 17 | `DIPPR_Doc`      | DIPPR Fit Equations documentation (Chemicals library). URL: https://chemicals.readthedocs.io/chemicals.dippr.html |
| 18 | `WolframAlpha`   | WolframAlpha Online Integral Calculator — used to verify closed-form antiderivatives. URL: https://www.wolframalpha.com/calculators/integral-calculator/ |
| 19 | `Asano2006`      | Asano, K. — *Mass Transfer: From Fundamentals to Modern Industrial Applications*. Wiley-VCH, 2006. Lennard-Jones collision parameters (σ, ε/kB). |
| 20 | `White3`         | White, F.M. — *Viscous Fluid Flow*, 3rd ed. McGraw-Hill, 2006. Sutherland viscosity parameters (μ₀, T₀, S) in Appendix A. Power-law and Sutherland fits of viscosity and thermal conductivity (Tables 1-2, 1-3, A-6) and Lennard-Jones σ, ε/k (Table A-7) in `shared/sources/transport-parameters.json`. |
| 21 | `Mikheev1977`    | Михеев М.А., Михеева И.М. — *Основы теплопередачи* (Fundamentals of Heat Transfer), 2nd ed. Энергия, 1977. Nu correlations for turbulent pipe flow (Mikheev equation); gas radiation heat transfer coefficients; boiling ch. 4 (nucleate α∼q^(2/3), water (4-11), critical flux A≈0.14, film Bromley 0.62, film-cessation factor c∈[0.8,1.0]). |
| 22 | `Whitaker1972`   | Whitaker, S. — *Forced Convection Heat Transfer Correlations for Flow in Pipes, Past Flat Plates, Single Cylinders, Single Spheres, and for Flow in Packed Beds and Tube Bundles*. AIChE Journal, 18(2), pp. 361–371, 1972. Nu correlations for external and internal forced convection. |
| 23 | `NASA9`          | Burcat, A.; Ruscic, B. — *Third Millennium Ideal Gas and Condensed Phase Thermochemical Database for Combustion with Updates from Active Thermochemical Tables*. ANL-05/20, 2005. NASA-9 polynomial format coefficients for a wide range of species; the database (`shared/processed/NASA/nasa9.json`) also contains the McBride, B.J.; Gordon, S. NASA RP-1311 (1996) set ("NASA RP-1311 set" in compound files). URL: https://publications.anl.gov/anlpubs/2005/07/53802.pdf |
| 24 | `CaltechSDT`     | California Institute of Technology Explosion Dynamics Laboratory — *Shock and Detonation Toolbox: Thermodynamic Data*. Caltech, maintained. Contains NASA-7 and NASA-9 coefficient databases. URL: https://shepherd.caltech.edu/EDL/PublicResources/sdt/thermo.html |
| 25 | `BurcatELTE`     | Burcat, A.; Ruscic, B.; Goos, E. — *Extended Third Millennium Thermodynamic Database of New NASA Polynomials with Active Thermochemical Tables update*. Hosted at ELTE (Eötvös Loránd University), updated continuously. URL: https://respecth.elte.hu/burcat.php |
| 26 | `Basu2006`       | Basu, P. — *Combustion and Gasification in Fluidized Beds*. CRC Press (Taylor & Francis), 2006, pp. 45–78. Solid fuel properties: `charcoal-briquette` preset (p. 67). |
| 27 | `VanKrevelen1993` | Van Krevelen, D.W. — *Coal: Typology – Physics – Chemistry – Constitution*, 3rd ed. Elsevier, 1993, pp. 220–250. Solid fuel properties: `charcoal-oak` preset (p. 235). |
| 28 | `Laurendeau1978` | Laurendeau, N.M. — *Heterogeneous Kinetics of Coal Char Gasification and Combustion*. Progress in Energy and Combustion Science, 4(4), pp. 221–270, 1978. Char surface reaction kinetics (`BED_REACTIONS`). |
| 29 | `Turns2012`      | Turns, S.R. — *An Introduction to Combustion: Concepts and Applications*, 3rd ed. McGraw-Hill, 2012, pp. 120–145. Gas-phase reaction kinetics (`BED_REACTIONS`). |
| 30 | `Higman2008`     | Higman, C.; van der Burgt, M. — *Gasification*, 2nd ed. Gulf Professional Publishing (Elsevier), 2008, pp. 78–95. Boudouard and water-gas reactions (`BED_REACTIONS`). |
| 31 | `IUPAC2021`      | Prohaska, T. et al. — *Standard Atomic Weights of the Elements 2021 (IUPAC Technical Report)*. Pure and Applied Chemistry, 94(5), pp. 573–600, 2022. Conventional atomic weights (gas `Mr` values in `COMPOUND_LIBRARY`). URL: https://doi.org/10.1515/pac-2019-0603 |
| 32 | `NISTWebBook`    | Linstrom, P.J.; Mallard, W.G. (eds.) — *NIST Chemistry WebBook*, NIST Standard Reference Database Number 69. National Institute of Standards and Technology, maintained. Reference data for fits (NH3 Sutherland viscosity); Shomate Cp coefficients. URL: https://webbook.nist.gov/chemistry/ |
| 33 | `Ergun1952`      | Ergun, S. — *Fluid Flow through Packed Columns*. Chemical Engineering Progress, 48(2), pp. 89–94, 1952. Packed-bed pressure drop (`AerodynamicsService`). |
| 34 | `Perry8`         | Green, D.W.; Perry, R.H. (eds.) — *Perry's Chemical Engineers' Handbook*, 8th ed. McGraw-Hill, 2008. DIPPR Eq. 102 coefficients: Table 2-312 (vapor viscosity) and Table 2-314 (vapor thermal conductivity) for the fuel gases C2H6 … C3H6. Machine-readable copies of both tables: CalebBell/chemicals, `chemicals/Viscosity/Table 2-312 …tsv` and `chemicals/Thermal Conductivity/Table 2-314 …tsv`. Also Cp (Tables 2-151, 2-153) and liquid viscosity (Table 2-313). URL: https://github.com/CalebBell/chemicals |
| 35 | `Eakin1963`      | Eakin, B.E.; Ellington, R.T. — *Predicting the Viscosity of Pure Light Hydrocarbons*. Journal of Petroleum Technology, 15(2), pp. 210–214, 1963 (Trans. AIME 228). Table 1: Sutherland constants μ = B·T^1.5/(T + S) [μP, °R] for methane, ethane, propane, n-butane. URL: https://doi.org/10.2118/397-PA |
| 36 | `NISTJANAF`      | Chase, M.W. Jr. — *NIST-JANAF Thermochemical Tables*, 4th ed. Journal of Physical and Chemical Reference Data, Monograph 9, 1998 (NIST Standard Reference Database 13). Cp, S, H−H(298), ΔfH, ΔfG, log Kf and phase-transition temperatures of condensed and gaseous species; tables cited by ID (e.g. `O-045`). Machine-readable copy: py-janaf (n-takumasa), `src/janaf/data`, URL: https://github.com/n-takumasa/py-janaf. URL: https://janaf.nist.gov |
| 37 | `CRC95`          | Haynes, W.M.; Bruno, T.J.; Lide, D.R. (eds.) — *CRC Handbook of Chemistry and Physics*, 95th ed. CRC Press, 2014. Melting and boiling points, densities, heats of fusion, ΔfH°, ΔfG°, S° and Cp at 298.15 K. |
| 38 | `Yaws2014`       | Yaws, C.L. — *Thermophysical Properties of Chemicals and Hydrocarbons*, 2nd ed. Gulf Professional Publishing, 2014. Critical constants, acentric factors, boiling points, gas ΔfH° and S°. |
| 39 | `Zabransky1996`  | Zabransky, M.; Ruzicka, V. Jr.; Majer, V.; Domalski, E.S. — *Heat Capacity of Liquids: Critical Review and Recommended Values*. J. Phys. Chem. Ref. Data Monograph 6, 1996. Liquid Cp correlations. |
| 40 | `TRC1994`        | Thermodynamics Research Center — *Thermodynamics of Organic Compounds in the Gas State*, Vol. II. TRC, 1994. Ideal-gas Cp coefficients. |
| 41 | `VDI2010`        | VDI e.V. (ed.) — *VDI Heat Atlas*, 2nd ed. Springer, 2010. PPDS correlations: liquid and gas viscosity and thermal conductivity, liquid density, vapour pressure, enthalpy of vaporization, surface tension. |
| 42 | `Magalhaes2013`  | Magalhães, A.L.; Lito, P.F.; Da Silva, F.A.; Silva, C.M. — *Simple and Accurate Correlations for Diffusion Coefficients of Solutes in Liquids and Supercritical Fluids over Wide Ranges of Temperature and Density*. The Journal of Supercritical Fluids, 76, pp. 94–114, 2013. Lennard-Jones σ and ε/k of about 320 compounds (chemicals `MagalhaesLJ.tsv`). URL: https://doi.org/10.1016/j.supflu.2013.02.002 |
| 43 | `Svehla1962`     | Svehla, R.A. — *Estimated Viscosities and Thermal Conductivities of Gases at High Temperatures*. NASA Technical Report R-132, 1962. Lennard-Jones σ and ε/k (via White, Viscous Fluid Flow, Table A-7; `shared/sources/transport-parameters.json`). |
| 44 | `Itean1961`      | Itean, E.C.; Glueck, A.R.; Svehla, R.A. — *Collision Integrals for a Modified Stockmayer Potential*. NASA Technical Note D-481, Lewis Research Center, 1961. Stockmayer σ, ε/k, δ and dipole moments of polar molecules (Table III; `shared/sources/transport-parameters.json`). |
| 45 | `Svehla1995`     | Svehla, R.A. — *Transport Coefficients for the NASA Lewis Chemical Equilibrium Program*. NASA Technical Memorandum 4647, 1995. Data sources of the CEA transport fits: potentials (Lennard-Jones, Stockmayer, Exp-6, corresponding states), modified Eucken Z, binary diffusion pairs (Table I; `shared/sources/transport-parameters.json`). |
| 46 | `Mamedov2014`    | Mamedov, B.A.; Somuncu, E. — *Analytical treatment of second virial coefficient over Lennard-Jones (2n–n) potential and its application to molecular systems*. Journal of Molecular Structure, 1068, pp. 164–169, 2014. Lennard-Jones σ and ε/k fitted to second virial coefficients (Table 1; `shared/sources/transport-parameters.json`). |
| 47 | `NBS1982`        | Wagman, D.D.; Evans, W.H.; Parker, V.B.; Schumm, R.H.; Halow, I.; Bailey, S.M.; Churney, K.L.; Nuttall, R.L. — *The NBS Tables of Chemical Thermodynamic Properties. Selected values for inorganic and C1 and C2 organic substances in SI units*. Journal of Physical and Chemical Reference Data, 11, Suppl. 2 (1982). Erratum: Journal of Physical and Chemical Reference Data, 18(4), 1807–1812 (1989). Data files: https://data.nist.gov/pdr/metrics/mds2-2124 (DOI 10.18434/M32124; `shared/sources/NBS/NBS_Tables_with_ErratumValues.csv`). |
| 48 | `NISTMoltenSalts` | NIST Properties of Molten Salts Database, formerly Standard Reference Database 27. Critically evaluated density, surface tension and viscosity of inorganic salts in the molten state, drawn from the Janz molten-salt series (literature 1890–1990). Distributed by NIST 1990–2004, not maintained since 1991, and no longer Standard Reference Data. Data files: https://data.nist.gov/pdr/lps/ark:/88434/mds2-2298 (`shared/sources/NIST-molten-salts/`). |
| 49 | `Hirschfelder1954` | Hirschfelder, J.O.; Curtiss, C.F.; Bird, R.B. — *Molecular Theory of Gases and Liquids*. Wiley, New York, 1954. Lennard-Jones force constants (ε/k, σ) transcribed from University at Buffalo CE 407 Appendix 19: https://wwwcourses.sens.buffalo.edu/ce407/notes/ce407_notes_Lennard_Jones.pdf (`shared/sources/ce407_notes_Lennard_Jones.pdf`; table `hirschfelder1954-lj` in `shared/sources/transport-parameters.json`). |
| 50 | `Huber2019`      | Huber, M.L. — VISCOSITY OF GASES. In *CRC Handbook of Chemistry and Physics*. CRC Press, Boca Raton, FL, 2019. Updated recommended dilute-gas viscosities vs temperature (generally at 100 kPa or saturation vapor pressure if lower; P=0 denotes the zero-density limit). NIST page: https://www.nist.gov/publications/viscosity-gases-0 (source `shared/sources/compound-data/viscosity/Dilute gas Transport Tables viscosity.2018.aug4.pdf.pdf`; processed `shared/processed/viscosity-gases/crc-huber-2019/`; compound-data join `shared/sources/viscosity-gases-huber-2019.json`, file key `huber2019Viscosity`). |
| 51 | `Chung1988`      | Chung, T.H.; Ajlan, M.; Lee, L.L.; Starling, K.E. — *Generalized multiparameter correlation for nonpolar and polar fluid transport properties*. Industrial & Engineering Chemistry Research, 27(4), pp. 671–679, 1988. DOI: 10.1021/ie00076a024. High-pressure gas thermal conductivity and viscosity corresponding-states method as presented in Poling, Prausnitz & O'Connell, *The Properties of Gases and Liquids*, 5th ed., §§9–10. |
| 52 | `CoolProp`       | Bell, I.H.; Wronski, J.; Quoilin, S.; Lemort, V. — *Pure and Pseudo-pure Fluid Thermophysical Property Evaluation and the Open-Source Thermophysical Property Library CoolProp*. Industrial & Engineering Chemistry Research, 53(6), pp. 2498–2508, 2014. DOI: 10.1021/ie4033999. Helmholtz EOS fluid files (`dev/fluids/*.json`), mixture binary pairs and departure functions (`dev/mixtures/`) vendored under `shared/sources/coolprop/` from https://github.com/CoolProp/CoolProp. |
| 53 | `NISTIR8209`     | Huber, M.L. — *Models for Viscosity, Thermal Conductivity, and Surface Tension of Selected Pure Fluids as Implemented in REFPROP v10.0*. NIST Interagency/Internal Report (NISTIR) 8209, National Institute of Standards and Technology, Gaithersburg, MD, 2018. DOI: 10.6028/NIST.IR.8209. URL: https://nvlpubs.nist.gov/nistpubs/ir/2018/NIST.IR.8209.pdf. Pure-fluid λ = λ⁰(T) + λʳ(T,ρ) + λcrit as carried in CoolProp `TRANSPORT.conductivity` (dedicated polynomial / ECS residual forms). |
| 54 | `AbuEishah2001`  | Abu-Eishah, S.I. — *Correlations for the Thermal Conductivity of Metals as a Function of Temperature*. International Journal of Thermophysics, 22(6), pp. 1855–1868, 2001. DOI: 10.1023/A:1013141728964. Multilinear fits k = a·T^b·e^(cT)·e^(d/T) (W·m⁻¹·K⁻¹); source tables under `shared/sources/metal-data/raw-tables/thermal_conductivity_metals*.json`. |
| 55 | `AsmHandbook2005Vol1` | ASM International — *ASM Handbook, Volume 1: Properties and Selection: Irons, Steels, and High-Performance Alloys*. ASM International, 2005. Composition and physical-property tables for carbon/alloy/stainless/tool steels, heat-resistant steels, superalloys and hardfacing alloys; OCR’d under `shared/sources/metal-data/raw-tables/` and synthesized to `shared/processed/metal-data/`. |
| 56 | `Andrews1965`    | Andrews, K.W. — *Empirical formulae for the calculation of some transformation temperatures*. Journal of the Iron and Steel Institute, 203, pp. 721–727, 1965. Ac1 / Ac3 (°C) from steel composition (wt%). |
| 57 | `Inden1981`      | Inden, G. — *The role of magnetism in the calculation of phase diagrams*. Physica B+C, 103(1), pp. 82–100, 1981. Magnetic contribution to heat capacity: logarithmic Inden form in τ = T/Tc (LRO below Tc, SRO above). |
| 58 | `HillertJarl1978` | Hillert, M.; Jarl, M. — *A model for alloying in ferromagnetic metals*. CALPHAD, 2(3), pp. 227–238, 1978. Truncated power-series form of Inden’s magnetic Cp used in CALPHAD; cited for context (metal-data Cp fits use Inden’s logarithmic shape). |
| 59 | `Hargreaves2020ElMD` | Hargreaves, C.J.; Dyer, M.S.; Gaultois, M.W.; Kurlin, V.A.; Rosseinsky, M.J. — *The Earth Mover’s Distance as a Metric for the Space of Inorganic Compositions*. Chemistry of Materials, 32(24), pp. 10610–10620, 2020. DOI: 10.1021/acs.chemmater.0c03381. Open Python package `ElMD` (mod_petti scale); used for metal-data donor composition distance. |
| 60 | `RobieHemingway1995` | Robie, R.A.; Hemingway, B.S. — *Thermodynamic Properties of Minerals and Related Substances at 298.15 K and 1 Bar (10⁵ Pascals) Pressure and at Higher Temperatures*. U.S. Geological Survey Bulletin 2131, 1995. DOI: 10.3133/b2131. Source PDF under `shared/sources/compound-data/` (tmp copy under `tmp/sources/thermodynamic/mineral-tables/`); OCR dumps under `tmp/sources/thermodynamic/mineral-tables/OCR/usgs-bulletin-2131/`; staging dataset under `shared/processed/minerals-thermodynamic/robie-hemingway-1995/`. |
| 61 | `HollandPowell2011` | Holland, T.J.B.; Powell, R. — *An improved and extended internally consistent thermodynamic dataset for phases of petrological interest, involving a new equation of state for solids*. Journal of Metamorphic Geology, 29(3), pp. 333–383, 2011 (TC-DS633). Perple_X datafile `hp633ver.dat`; staging under `shared/processed/minerals-thermodynamic/holland-powell-ds633/`. |
| 62 | `Abdul2023`      | Abdul, W. — PhD thesis, University of Aberdeen / related CCR paper on CaO–SiO2 3rd-generation CALPHAD. Appendix B TDB for CaO–SiO2–Al2O3–MgO–Fe–O solids + associate liquid; staging `shared/processed/minerals-thermodynamic/abdul-2023/`. |
| 63 | `Mao2005`        | Mao, H. — *Thermodynamic modelling and assessment of some alumino-silicate systems*. Doctoral dissertation, KTH, Stockholm, 2005. Ionic two-sublattice assessments of CAS, MAS, YAS. |
| 64 | `Pankratz1982`   | Pankratz, L.B. — *Thermodynamic Properties of Elements and Oxides*. U.S. Bureau of Mines Bulletin 672, 1982. Public-domain tables for elements and binary oxides. |
| 65 | `Jung2009AlTiO`  | Jung, I.-H.; Eriksson, G.; Wu, P.; Pelton, A. — *Thermodynamic Modeling of the Al2O3–Ti2O3–TiO2 System*. ISIJ International, 49(9), pp. 1290–1297, 2009. Al2TiO5 (tialite) + liquid MQM parameters. |
| 66 | `Malan2019`      | Malan, W.D.; Akdogan, G.; Taskinen, P.; Zietsman, J. — *Phase equilibria and thermodynamic evaluation of the Fe-Ti-V-O system in air*. Calphad, 65, pp. 141–154, 2019. Fe2TiO5 Hf298/S298/Cp in Table 4. |
| 67 | `Watanabe2000`   | Maruo, H.; Iyama, H.; Suehiro, T.; Tanaka, T.; Hara, S. — *Measurement of Heat Content of Cuspidine (3CaO·2SiO2·CaF2)*. Journal of High Temperature Society, 26(4), pp. 145–148, 2000. ΔHfus = 119 kJ/mol at 1683 K. |
| 68 | `Koroleva2017`   | Koroleva, O.N.; Shtenberg, M.V.; Bychinsky, V.A.; Tupitsyn, A.A.; Chudnenko, K.V. — *Methods for calculating and matching thermodynamic properties of silicate and borate compounds*. Bulletin of the South Ural State University. Ser. Chemistry, 9(1), pp. 39–48, 2017. Tables 1–2 alkali silicate/borate S298/Hf298; regression eqs (6)(7)(10)(11). |
| 69 | `Nagai2009`      | Nagai, T.; Ogasawara, K.; Maeda, M. — related J. Chem. Thermodyn. 41(11) work on Al2O3–B2O3; ThermoML dump `j.jct.2009.06.002.json` under `shared/sources/minerals-thermodynamic/`. |
| 70 | `Mao2006`        | Mao, H.; Hillert, M.; Selleby, M.; Sundman, B. — *Thermodynamic Assessment of the CaO–Al2O3–SiO2 System*. J. Am. Ceram. Soc., 89(1), pp. 298–308, 2006. Ionic two-sublattice liquid with AlO2−; Tables I (solids) and III (liquid G + L). Source PDF `tmp/sources/thermodynamic/oxide-melt-assessments/Thermodynamic assessment of the CaO-Al2O3-SiO2 system (Mao, Hillert, Selleby 2006).pdf`. |
| 71 | `Yazhenskikh2007` | Yazhenskikh, E.; Hack, K.; Müller, M. — GTT workshop slides (2007). Associate-species slag model for Me2O–Al2O3–SiO2 (Me=Na,K). Staging from OCR of the 2007 workshop PDF (species inventory; numeric L not printed). |
| 72 | `Yazhenskikh2008` | Yazhenskikh, E.; Hack, K.; Müller, M. — GTT workshop slides (2008). Alkali oxide–silicate–aluminate assessments. |
| 73 | `Yazhenskikh2009` | Yazhenskikh, E.; Hack, K.; Müller, M. — GTT workshop slides (2009). Optimisation of Na2O–Al2O3–SiO2 / K2O–Al2O3–SiO2 solutions. |
| 74 | `NSRDS21`        | Benson, S.W.; O’Neal, H.E. — *Kinetic Data on Gas Phase Unimolecular Reactions*. NSRDS-NBS 21, National Bureau of Standards, 1970. Preferred Arrhenius log₁₀ A [s⁻¹] and E for homogeneous gas-phase unimolecular reactions. URL: https://nvlpubs.nist.gov/nistpubs/Legacy/NSRDS/nbsnsrds21.pdf. Local PDF: `tmp/sources/nsrds/kinetic-monographs/Kinetic data on gas phase unimolecular reactions (Benson, O'Neal 1970).pdf`; OCR rows → `shared/processed/nsrds21/nsrds21-arrhenius.json`. |
| 75 | `ICTAC2011`      | Vyazovkin, S. et al. — *ICTAC Kinetics Committee recommendations for performing kinetic computations on thermal analysis data*. Thermochim. Acta 520, 1–19, 2011. DOI: 10.1016/j.tca.2011.03.034. Multi-heating-rate / isoconversional policy for measured kinetics. |
| 76 | `ICTAC2022`      | Vyazovkin, S. et al. — *ICTAC Kinetics Committee recommendations for analysis of thermal decomposition kinetics*. Thermochim. Acta 719, 179384, 2022. DOI: 10.1016/j.tca.2022.179384. Stability is kinetic at stated conditions of interest; a lone DSC onset is not sufficient. |
| 77 | `SternNSRDS7`    | Stern, K.H.; Weise, E.L. — *High Temperature Properties and Decomposition of Inorganic Salts, Part 1, Sulfates*. NSRDS-NBS 7, National Bureau of Standards, 1966. Equilibrium decomposition pressures for sulfates. URL: https://nvlpubs.nist.gov/nistpubs/Legacy/NSRDS/nbsnsrds7.pdf |
| 78 | `SternNSRDS30`   | Stern, K.H.; Weise, E.L. — *High Temperature Properties and Decomposition of Inorganic Salts, Part 2, Carbonates*. NSRDS-NBS 30, National Bureau of Standards, 1969. Equilibrium P_CO₂(T) for carbonates. URL: https://nvlpubs.nist.gov/nistpubs/Legacy/NSRDS/nbsnsrds30.pdf |
| 79 | `SternNitrates1972` | Stern, K.H. — *High Temperature Properties and Decomposition of Inorganic Salts, Part 3, Nitrates and Nitrites*. J. Phys. Chem. Ref. Data 1(3), 747–772, 1972. URL: https://srd.nist.gov/jpcrdreprint/1.3253104.pdf |
| 80 | `Nakamoto2007`   | Nakamoto, M.; Miyabayashi, Y.; Holappa, L.; Tanaka, T. — A Model for Estimating Viscosities of Aluminosilicate Melts Containing Alkali Oxides. ISIJ International 47(10), 1409–1415, 2007. Structural α / NBO–FO / Al–BO viscosity model; A = 4.80×10⁻⁸ Pa·s; E = 5.21×10⁵ J. DOI: https://doi.org/10.2355/isijinternational.47.1409 |
| 81 | `Nakamoto2009`   | Nakamoto, M.; Tanaka, T.; et al. — A Model for Estimating the Viscosity of Molten Aluminosilicate Containing CaF₂. ISIJ International 49(3), 343–348, 2009. Extends the 2007 structural α model with α_CaF₂ = 10.8 (α_CaF₂/α_CaO = 2.7); requires X(CaO) ≥ X(CaF₂). DOI: https://doi.org/10.2355/isijinternational.49.343 |
| 82 | `Iida2000`       | Iida, T.; Sakai, H.; Kita, Y.; Shigeno, K. — An Equation for Accurate Prediction of the Viscosities of Blast Furnace Type Slags from Chemical Composition. ISIJ International 40, S110–S114, 2000. A(T)/E(T) + Bi* modified basicity viscosity model. |
| 83 | `Kekkonen2012`   | Kekkonen, M.; Oghbasilasie, H.; Louhenkilpi, S. — Viscosity models for molten slags. Aalto University publication series SCIENCE + TECHNOLOGY 12/2012. Survey of Urbain, Riboud, NPL, Iida, KTH; Iida Table 9 η₀ᵢ/αᵢ and A(T), E(T), α*_Al₂O₃. |
| 84 | `Liu2019`        | Liu, Z.; Dekkers, R.; Blanpain, B.; Guo, M. — Experimental Study on the Viscosity of Stainless Steelmaking Slags. ISIJ International 59(3), 404–411, 2019. Iida eqs 4–10; stainless-optimised α*_Al₂O₃ (a,b,c) at 1600 °C; solid-bearing Herschel–Bulkley notes. |
| 85 | `Kalicka2009`    | Kalicka, Z.; Kawecka-Cebula, E.; Pytel, K. — Application of the Iida Model for Estimation of Slag Viscosity for Al₂O₃–Cr₂O₃–CaO–CaF₂ Systems. Archives of Metallurgy and Materials 54(1), 179–187, 2009. Family-fitted a(T), b(T) and CaF₂ Bcorr; Table 2 αᵢ including Cr₂O₃. |
| 86 | `ConcentrativePropertiesHandbook` | Wolf, A.V. — *Aqueous Solutions and Body Fluids*. Hoeber, 1966. Concentrative properties table (density, refractive index, freezing-point depression, viscosity at 20 °C) as reprinted in CRC-style handbooks; also cites Söhnel & Novotný (1985) for wider-range densities. |
| 87 | `FrenchHamill1929` | French, H.J.; Hamill, T.E. — Quenching of steels from austenitising temperatures in hot aqueous solutions (Bureau of Standards Journal of Research, Vol. 3, 1929). Cooling times from 875 °C for water, NaCl, NaOH and oils; ranking of liquids by cooling speed. |
| 88 | `Grabov2014`     | Grabov, Moskalenko & Grabova — Cooling capacity of geo-mineral (bischofite) solutions versus water and 10 % NaCl (Наукові праці ОНАХТ, 2014). Inconel 600 probe from 850 °C; Table 2 cooling times and rates. |
| 89 | `KobaskoHtFundamentals` | Kobasko, N.I. — Heat Transfer Fundamentals Concerning Quenching Materials in Cold Fluids. IntechOpen, 2023. DOI: https://doi.org/10.5772/intechopen.113240. Real vs effective HTC (Table 1), French sphere cooling times (Table 2), form coefficients k_F (Table 6), nucleate-boiling HTC vs bath temperature (Table 7). |
| 90 | `Kobasko2022Contemporary` | Kobasko, N.I. — Contemporary Methods of Super Strong Materials Design via Intense Quench Process. International Journal of Innovative Research in Sciences and Engineering Studies (IJIRSES) 2(5), 2022. Ω(Bi) correlation (Table 2) for transient nucleate boiling duration. |
| 91 | `RussianPhaseEquilibriaHandbook` | Киргинцев А. Н., Трушникова Л. Н., Лаврентьева В. Г. — *Растворимость неорганических веществ в воде. Справочник.* Изд-во «Химия», Л., 1972 (248 pp, 87 tables, 589 figures). Binary salt–water solubility diagrams with special-point tables and boiling curves; pool scans MgCl₂ Fig. 47 (p. 25) and CaCl₂ Figs. 48–50 (p. 26). |
| 92 | `Conde2014`      | Conde Engineering (M. Conde) — Aqueous solutions of lithium and calcium chlorides: property formulations for use in air conditioning equipment design. Engineering report, 2014 (based on Conde, M.R., International Journal of Thermophysics 25, 2004). Closed formulas for SLE/VLE and transport/caloric properties of aqueous LiCl and CaCl₂. |
| 93 | `Kutateladze1979` | Кутателадзе С. С. — *Основы теории теплообмена* (Fundamentals of Heat Transfer Theory), 1979. Boiling ch. 21–22: Labuntsov nucleate α∼q^(2/3) (21.5.1), bubble growth β_*≈3.5 (21.3.11), film-boiling β∈[0.436,0.690] and β₁∈[0.500,0.705] (21.7), critical-flux constant k=0.14 / Zuber k≈π/24≈0.13 (22.2.5–22.2.7). |
| 94 | `KobaskoIq2Salt` | Kobasko, N.I.; Moskalenko, A.A.; Mazurenko, E.A.; Medvedev, A.M. — Intensive Quenching of Tools in Water Salt Solutions. In *New Aspects of Fluid Mechanics, Heat Transfer and Environment* (WSEAS), ISSN 1792-4596. Fig. 1: first critical heat flux density q_cr1 versus NaCl/LiCl solution density; IQ-2 optimal-concentration quench practice. |
| 95 | `Kobasko2022Powder` | Kobasko, N.I. — Basics of Quench Process Hardening of Powder Materials and Irons in Liquid Media. European Journal of Applied Physics 4(3), 2022. DOI: http://dx.doi.org/10.24018/ejphysics.2022.4.3.173. Table V: martensite start temperature Ms versus carbon content in powder material. |
| 96 | `LaliberteCooper2004` | Laliberté, M.; Cooper, W.E. — A Model for Calculating the Density of Aqueous Electrolyte Solutions. J. Chem. Eng. Data 2004, 49(5), 1141–1151. DOI: https://doi.org/10.1021/je0498659. Supporting Information Part 1 (326 pp, one electrolyte in water): apparent specific volume (w+c2+c3 t)/((c0 w+c1) exp(1e-6 (t+c4)^2)), t in °C. |
| 97 | `Zemaitis1986`   | Zemaitis, J.F. Jr.; Clark, D.M.; Rafal, M.; Scrivner, N.C. — Handbook of Aqueous Electrolyte Thermodynamics. AIChE/DIPPR, Design Institute for Physical Property Data, 1986. Numbered activity and equilibrium formulas, and the Pitzer, Bromley, Meissner and Chen parameter tables those formulas use. |
| 98 | `Laliberte2009`  | Laliberté, M. — A Model for Calculating the Heat Capacity of Aqueous Solutions, with Updated Density and Viscosity Data. J. Chem. Eng. Data 2009, 54(6), 1725–1733. DOI: https://doi.org/10.1021/je8008123. Supporting dataset (figshare 2850472, file 4548211): solute coefficients and the measurements behind apparent density, viscosity, and heat capacity. |
| 99 | `WangAnderko2012` | Wang, P.; Anderko, A. — Modeling Thermal Conductivity of Electrolyte Mixtures in Wide Temperature and Pressure Ranges: Seawater and Its Main Components. International Journal of Thermophysics 33, 235–258 (2012). DOI: https://doi.org/10.1007/s10765-012-1154-8. Ion and pair coefficients for aqueous thermal conductivity, plus the speciation parameters printed in the appendix. |
| 100 | `Magomedov1998`  | Магомедов У. Б. — Теплопроводность бинарных и многокомпонентных водных растворов неорганических веществ. Теплофизика высоких температур, 1998, том 36, № 1, с. 48–54. Поступила 21.08.1996. Salt coefficients and the experimental columns of Tables 2–5. The English translation is cited elsewhere as High Temp. 36, 44 (1998); this entry follows the Russian pages printed on the source. |
| 101 | `MohamadJawad2022` | Mohamad, D.; Jawad, M.A.; Grimaldo Guerrero, J.W.; Rachman, T.T.; Hoi, H.T.; Shaikhlislamov, A.Kh.; Kadhim, M.M.; Hasan, S.Y.; Surendar, A. — Thermal Conductivity and Dynamic Viscosity of Highly Mineralized Water. Fluid Dynamics & Materials Processing 18(3), 851–866 (2022). DOI: https://doi.org/10.32604/fdmp.2022.019485. Riedel ion coefficients, system coefficients, and the pressure corrections for conductivity and viscosity. |
| 102 | `AseyevProperties1999` | Aseyev, G.G. — Electrolytes: Properties of Solutions. Begell House, 1999. DOI: https://doi.org/10.1615/978-1-56700-106-8.0. Section II experimental thermal-conductivity and surface-tension grids. Section I coefficient tables are the same family as the 2001 methods handbook and are not a second copy. |
| 103 | `AseyevEquilibria1999` | Aseyev, G.G. — Electrolytes: Equilibria in Solutions and Phase Equilibria. Begell House, 1999. https://www.begellhouse.com/books/7b1975610b3a3402.html. Part II experimental vapor pressure, water activity, and osmotic coefficient. Part I formulas repeat the methods handbook. |
| 104 | `AseyevMethods2001` | Aseyev, G.G. — Electrolytes: Methods for Calculation of the Physicochemical Parameters of Multicomponent Systems. Begell House, 2001. DOI: https://doi.org/10.1615/978-1-56700-157-0.0. The coefficient copy used for density, activity, vapor pressure, heat capacity, thermal conductivity, surface tension, viscosity, and electrical conductivity. Worked examples are printed formula results. |
| 105 | `Matubayasi2014` | Matubayasi, N. — Surface Tension and Related Thermodynamic Quantities of Aqueous Electrolyte Solutions. Surfactant Science Series, vol. 157. CRC Press / Taylor & Francis, © 2014 (version date 20130801). ISBN 978-1-4398-8089-0. Appendix tables A.6–A.44 are measured surface tension; Table A.41 is the smoothed dγ/dm. The pure-water equation (3.1) is the Vargaftik form quoted in the text. |
| 106 | `LiLu2001`       | Li, Z.; Lu, B.C.-Y. — Surface Tension of Aqueous Electrolyte Solutions at High Concentrations — Representation and Prediction. Chemical Engineering Science 56(8), 2879–2888 (2001). DOI: https://doi.org/10.1016/S0009-2509(00)00525-X. Received 27 April 2000. Langmuir adsorption with Pitzer activities; Table 1 Γ∞ and K for 45 single electrolytes; Models 1 and 2 for mixtures. |

<!-- references:end -->

---

## Adding a New Reference

References live in one file, [`shared/references/references.json`](../shared/references/references.json), shared by the backend, the Python service and this document. The `RefKey` enums, both `REFERENCES_META` and the table above are generated from it; never edit them by hand.

1. Append an entry with the next sequential `index`.
2. Choose a descriptive `key` in `PascalCase` (e.g. `Author` or `AuthorYYYY`), unique in the file.
3. Fill `name` (short form for `REFERENCES_META`), `year`, `url` if freely available, and `citation` (the table row: author(s), title, edition/year, publisher, URL, and what data type it supplies).
4. Run `make references-generate`. It rewrites `backend/src/common/thermal/enum/ref-key.enum.ts`, `backend/src/common/thermal/dto/ref-key.dto.ts`, `python/src/references/ref_key.py`, `python/src/references/references_meta.py` and the table above. `make references-check` fails when any of them differs from the JSON.
5. **Never renumber, rename or remove existing entries** — all `ref:` fields in compound files depend on the stability of this list.

---

## TODO — free-text citations not yet registered

These modules cite sources in comments / string fields (`Source:`, `Reference:`, `reference:`,
"Author (year)") that have no `RefKey`. Register each source (an entry in `shared/references/references.json`,
then `make references-generate`) and replace the free text with the key (+ page).

- [ ] **`Perry9` conductivity entries** (Ar, N2, NH3, NO, SO2, SO3, Air; `page` 324–330) carry the same
  DIPPR 102 coefficients as `Perry8` Table 2-314 — confirm the edition and page against the book.
- [ ] **Nu correlations** — `backend/src/modules/thermodynamics/helpers/nu-formulas/*.nu.ts`
  (pipe-duct, flat-plate, cylinder, sphere, tube-bank, natural-convection, special) and
  `helpers/nu-coefficients.helper.ts`: Churchill (–Bernstein, –Chu), Hilpert, Zukauskas, Gunn 1978
  (used by the combustion bed model), Wakao & Funazkri, Martin, McAdams, Raithby & Hollands, etc.
- [ ] **Transport / radiation** — `modules/thermodynamics/services/diffusion.service.ts` (Neufeld et al. 1972;
  may be cited as `Poling5`), `transport.service.ts`, `radiation.service.ts`.
- [ ] **Refractory** — `modules/refractory/**`: glass viscosity (Lakatos 1976, Fluegel 2007, Nakamoto,
  Iida, VTF/Arrhenius — `data/viscosity-parameters.data.ts`, `utils/glass-viscosity-*.util.ts`),
  packing / PSD (de Larrard etc. — `constants/packing.constants.ts`, `services/packing.service.ts`),
  Hetherington 1964 validation data, Mills 2011, phase equilibrium / eutectics, shrinkage,
  refractoriness, water demand, blend optimizer, Maxwell–Eucken (`services/thermal-performance.service.ts`),
  `constants/calculation.constants.ts` ("Reference: NIST database").
- [ ] **Numerics** — `common/utils/quadrature/` (`gauss-legendre-tables.constants.ts`,
  `gauss-legendre.util.ts`, `simpson.util.ts`; Abramowitz & Stegun).
- [ ] **Chemistry** — `common/chemistry/elements/periodic-table.data.ts` (CIAAW Abridged Standard
  Atomic Weights 2024, https://www.ciaaw.org/abridged-atomic-weights.htm).
- [ ] **Other** — `modules/metals/data/materials/metal-thermal.data.ts`,
  `common/thermal/compound/composition/air.composition.ts`,
  `modules/thermal-distribution/utils/characteristic-length.ts`,
  `modules/recuperator/services/*.ts`, `modules/thermal-exchange/services/*.ts` (check each citation).

