"""
references.references_meta — Machine-readable metadata for every RefKey entry.

AUTO-GENERATED from shared/references/references.json by scripts/generate_references.py — do not edit; run `make references-generate`.
"""
from __future__ import annotations

from typing import NotRequired, TypedDict

from references.ref_key import RefKey


class ReferenceMeta(TypedDict):
    """Metadata record for one literature reference."""

    index: int
    name: str
    year: str
    url: NotRequired[str]


REFERENCES_META: dict[RefKey, ReferenceMeta] = {
    RefKey.Szargut:                         {'index': 1, 'name': 'Szargut — Termodynamika Techniczna', 'year': 'multi'},
    RefKey.Incropera:                       {'index': 2, 'name': 'Incropera et al. — Fundamentals of Heat and Mass Transfer 6th ed.', 'year': '2007', 'url': 'https://booksite.elsevier.com/9780750683661/Appendix_C.pdf'},
    RefKey.NBS1955:                         {'index': 3, 'name': 'Hilsenrath et al. — NBS Tables of Thermal Properties of Gases', 'year': '1955', 'url': 'https://www.govinfo.gov/content/pkg/GOVPUB-C13-89baf9f9b4a43e5f25820bd51b0f3f11/pdf/GOVPUB-C13-89baf9f9b4a43e5f25820bd51b0f3f11.pdf'},
    RefKey.Perry7:                          {'index': 4, 'name': "Perry's Chemical Engineers' Handbook 7th ed.", 'year': '1997'},
    RefKey.Borgnakke:                       {'index': 5, 'name': 'Borgnakke & Sonntag — Thermodynamic and Transport Properties', 'year': '1997', 'url': 'https://engineering.wayne.edu/mechanical/pdfs/thermodynamic-_tables-updated.pdf'},
    RefKey.Yaws1999:                        {'index': 6, 'name': 'Yaws — Chemical Properties Handbook', 'year': '1999'},
    RefKey.Poling5:                         {'index': 7, 'name': "Poling, Prausnitz, O'Connell — The Properties of Gases and Liquids 5th ed.", 'year': '2000'},
    RefKey.NASA7:                           {'index': 8, 'name': 'McBride, Zehe, Gordon — NASA TM-2002-211556', 'year': '2002'},
    RefKey.Burcat2005:                      {'index': 9, 'name': 'Burcat & Ruscic — ANL-05/20', 'year': '2005'},
    RefKey.Lemmon2004:                      {'index': 10, 'name': 'Lemmon & Jacobsen — Viscosity and Thermal Conductivity for N2, O2, Ar, Air', 'year': '2004', 'url': 'https://trc.nist.gov/refprop/FAQ/NAO.PDF'},
    RefKey.Barreiro2019:                    {'index': 11, 'name': 'Barreiros et al. — Thermal conductivity of gases', 'year': '2019', 'url': 'https://www.physchemres.org/article_57774_2e932c91424b9180df6a5d3b309c8720.pdf'},
    RefKey.Jones2019:                       {'index': 12, 'name': 'Jones, Mason, Williams — Radiant emissivity', 'year': '2019', 'url': 'https://eprints.whiterose.ac.uk/133266/7/emissivity%20manuscript%20revision%20%28final%29.pdf'},
    RefKey.Sheindlin1974:                   {'index': 13, 'name': 'Шейндлин А.Е. (ed.) — Излучательные свойства твёрдых материалов. Справочник, Энергия', 'year': '1974'},
    RefKey.Bentz07:                         {'index': 14, 'name': 'Bentz & Prasad — Thermal Performance of Fire Resistive Materials', 'year': '2007', 'url': 'https://www.researchgate.net/publication/241211063'},
    RefKey.NIST_Cryo:                       {'index': 15, 'name': 'NIST Cryogenic Materials Properties Database', 'year': 'ongoing', 'url': 'https://trc.nist.gov/cryogenics/materials'},
    RefKey.Perry9:                          {'index': 16, 'name': "Perry's Chemical Engineers' Handbook 9th ed.", 'year': '2019'},
    RefKey.DIPPR_Doc:                       {'index': 17, 'name': 'DIPPR Fit Equations — Chemicals library documentation', 'year': 'ongoing', 'url': 'https://chemicals.readthedocs.io/chemicals.dippr.html'},
    RefKey.WolframAlpha:                    {'index': 18, 'name': 'WolframAlpha Online Integral Calculator', 'year': 'ongoing', 'url': 'https://www.wolframalpha.com/calculators/integral-calculator/'},
    RefKey.Asano2006:                       {'index': 19, 'name': 'Asano — Mass Transfer: From Fundamentals to Modern Industrial Applications', 'year': '2006'},
    RefKey.White3:                          {'index': 20, 'name': 'White — Viscous Fluid Flow 3rd ed.', 'year': '2006'},
    RefKey.Mikheev1977:                     {'index': 21, 'name': 'Михеев М.А., Михеева И.М. — Основы теплопередачи, 2-е изд., Энергия', 'year': '1977'},
    RefKey.Whitaker1972:                    {'index': 22, 'name': 'Whitaker S. — Forced Convection Heat Transfer Correlations for Flow in Pipes, Past Flat Plates, Single Cylinders, Single Spheres, and for Flow in Packed Beds and Tube Bundles, AIChE J. 18(2)', 'year': '1972'},
    RefKey.NASA9:                           {'index': 23, 'name': 'Burcat, A.; Ruscic, B. — Third Millennium Ideal Gas and Condensed Phase Thermochemical Database for Combustion with Updates from Active Thermochemical Tables, ANL-05/20. NASA-9 polynomial coefficients (with the McBride & Gordon NASA RP-1311 set).', 'year': '2005', 'url': 'https://publications.anl.gov/anlpubs/2005/07/53802.pdf'},
    RefKey.CaltechSDT:                      {'index': 24, 'name': 'Caltech EDL — Shock and Detonation Toolbox: Thermodynamic Data', 'year': 'ongoing', 'url': 'https://shepherd.caltech.edu/EDL/PublicResources/sdt/thermo.html'},
    RefKey.BurcatELTE:                      {'index': 25, 'name': 'Burcat, A.; Ruscic, B.; Goos, E. — Extended Third Millennium Thermodynamic Database (ELTE, updated)', 'year': 'ongoing', 'url': 'https://respecth.elte.hu/burcat.php'},
    RefKey.Basu2006:                        {'index': 26, 'name': 'Basu, P. — Combustion and Gasification in Fluidized Beds, CRC Press', 'year': '2006'},
    RefKey.VanKrevelen1993:                 {'index': 27, 'name': 'Van Krevelen, D.W. — Coal: Typology, Physics, Chemistry, Constitution, 3rd ed., Elsevier', 'year': '1993'},
    RefKey.Laurendeau1978:                  {'index': 28, 'name': 'Laurendeau, N.M. — Heterogeneous Kinetics of Coal Char Gasification and Combustion, Prog. Energy Combust. Sci. 4(4)', 'year': '1978'},
    RefKey.Turns2012:                       {'index': 29, 'name': 'Turns, S.R. — An Introduction to Combustion: Concepts and Applications, 3rd ed., McGraw-Hill', 'year': '2012'},
    RefKey.Higman2008:                      {'index': 30, 'name': 'Higman, C.; van der Burgt, M. — Gasification, 2nd ed., Gulf Professional Publishing', 'year': '2008'},
    RefKey.IUPAC2021:                       {'index': 31, 'name': 'Prohaska, T. et al. — Standard Atomic Weights of the Elements 2021 (IUPAC Technical Report), Pure Appl. Chem. 94(5)', 'year': '2022', 'url': 'https://doi.org/10.1515/pac-2019-0603'},
    RefKey.NISTWebBook:                     {'index': 32, 'name': 'Linstrom, P.J.; Mallard, W.G. (eds.) — NIST Chemistry WebBook, NIST Standard Reference Database 69', 'year': 'ongoing', 'url': 'https://webbook.nist.gov/chemistry/'},
    RefKey.Ergun1952:                       {'index': 33, 'name': 'Ergun, S. — Fluid Flow through Packed Columns, Chem. Eng. Prog. 48(2)', 'year': '1952'},
    RefKey.Perry8:                          {'index': 34, 'name': "Green, D.W.; Perry, R.H. (eds.) — Perry's Chemical Engineers' Handbook 8th ed., McGraw-Hill", 'year': '2008', 'url': 'https://github.com/CalebBell/chemicals'},
    RefKey.Eakin1963:                       {'index': 35, 'name': 'Eakin, B.E.; Ellington, R.T. — Predicting the Viscosity of Pure Light Hydrocarbons, J. Pet. Technol. 15(2), 210–214', 'year': '1963', 'url': 'https://doi.org/10.2118/397-PA'},
    RefKey.NISTJANAF:                       {'index': 36, 'name': 'Chase, M.W. Jr. — NIST-JANAF Thermochemical Tables, 4th ed., J. Phys. Chem. Ref. Data Monograph 9', 'year': '1998', 'url': 'https://janaf.nist.gov'},
    RefKey.CRC95:                           {'index': 37, 'name': 'Haynes, W.M.; Bruno, T.J.; Lide, D.R. (eds.) — CRC Handbook of Chemistry and Physics, 95th ed., CRC Press', 'year': '2014'},
    RefKey.Yaws2014:                        {'index': 38, 'name': 'Yaws, C.L. — Thermophysical Properties of Chemicals and Hydrocarbons, 2nd ed., Gulf Professional Publishing', 'year': '2014'},
    RefKey.Zabransky1996:                   {'index': 39, 'name': 'Zabransky, M.; Ruzicka, V. Jr.; Majer, V.; Domalski, E.S. — Heat Capacity of Liquids: Critical Review and Recommended Values, J. Phys. Chem. Ref. Data Monograph 6', 'year': '1996'},
    RefKey.TRC1994:                         {'index': 40, 'name': 'Thermodynamics Research Center — Thermodynamics of Organic Compounds in the Gas State, Vol. II, TRC', 'year': '1994'},
    RefKey.VDI2010:                         {'index': 41, 'name': 'VDI e.V. (ed.) — VDI Heat Atlas, 2nd ed., Springer', 'year': '2010'},
    RefKey.Magalhaes2013:                   {'index': 42, 'name': 'Magalhães, A.L.; Lito, P.F.; Da Silva, F.A.; Silva, C.M. — Simple and Accurate Correlations for Diffusion Coefficients of Solutes in Liquids and Supercritical Fluids, J. Supercrit. Fluids 76', 'year': '2013', 'url': 'https://doi.org/10.1016/j.supflu.2013.02.002'},
    RefKey.Svehla1962:                      {'index': 43, 'name': 'Svehla R.A. — Estimated Viscosities and Thermal Conductivities of Gases at High Temperatures, NASA TR R-132', 'year': '1962'},
    RefKey.Itean1961:                       {'index': 44, 'name': 'Itean E.C., Glueck A.R., Svehla R.A. — Collision Integrals for a Modified Stockmayer Potential, NASA TN D-481', 'year': '1961'},
    RefKey.Svehla1995:                      {'index': 45, 'name': 'Svehla R.A. — Transport Coefficients for the NASA Lewis Chemical Equilibrium Program, NASA TM-4647', 'year': '1995'},
    RefKey.Mamedov2014:                     {'index': 46, 'name': 'Mamedov B.A., Somuncu E. — Analytical treatment of second virial coefficient over Lennard-Jones (2n–n) potential, J. Mol. Struct. 1068', 'year': '2014'},
    RefKey.NBS1982:                         {'index': 47, 'name': 'Wagman et al. — NBS Tables of Chemical Thermodynamic Properties', 'year': '1982', 'url': 'https://data.nist.gov/pdr/metrics/mds2-2124'},
    RefKey.NISTMoltenSalts:                 {'index': 48, 'name': 'NIST Properties of Molten Salts Database (formerly SRD 27)', 'year': '1991', 'url': 'https://data.nist.gov/pdr/lps/ark:/88434/mds2-2298'},
    RefKey.Hirschfelder1954:                {'index': 49, 'name': 'Hirschfelder, Curtiss, Bird — Molecular Theory of Gases and Liquids', 'year': '1954', 'url': 'https://wwwcourses.sens.buffalo.edu/ce407/notes/ce407_notes_Lennard_Jones.pdf'},
    RefKey.Huber2019:                       {'index': 50, 'name': 'Huber — Viscosity of Gases (CRC Handbook)', 'year': '2019', 'url': 'https://www.nist.gov/publications/viscosity-gases-0'},
    RefKey.Chung1988:                       {'index': 51, 'name': 'Chung et al. — Generalized multiparameter corresponding-states correlation for viscosity and thermal conductivity', 'year': '1988', 'url': 'https://doi.org/10.1021/ie00076a024'},
    RefKey.CoolProp:                        {'index': 52, 'name': 'CoolProp — open-source thermophysical property library (Helmholtz EOS JSON)', 'year': '2026', 'url': 'https://github.com/CoolProp/CoolProp'},
    RefKey.NISTIR8209:                      {'index': 53, 'name': 'Huber — NIST IR 8209 REFPROP v10 viscosity, thermal conductivity, and surface tension models', 'year': '2018', 'url': 'https://doi.org/10.6028/NIST.IR.8209'},
    RefKey.AbuEishah2001:                   {'index': 54, 'name': 'Abu-Eishah — Correlations for the Thermal Conductivity of Metals as a Function of Temperature', 'year': '2001', 'url': 'https://doi.org/10.1023/A:1013141728964'},
    RefKey.AsmHandbook2005Vol1:             {'index': 55, 'name': 'ASM Handbook Vol. 1 — Properties and Selection: Irons, Steels, and High-Performance Alloys', 'year': '2005'},
    RefKey.Andrews1965:                     {'index': 56, 'name': 'Andrews — Empirical formulae for some transformation temperatures', 'year': '1965'},
    RefKey.Inden1981:                       {'index': 57, 'name': 'Inden — The role of magnetism in the calculation of phase diagrams', 'year': '1981'},
    RefKey.HillertJarl1978:                 {'index': 58, 'name': 'Hillert & Jarl — A model for alloying in ferromagnetic metals', 'year': '1978'},
    RefKey.Hargreaves2020ElMD:              {'index': 59, 'name': 'Hargreaves et al. — Earth Mover’s Distance for inorganic compositions (ElMD)', 'year': '2020', 'url': 'https://doi.org/10.1021/acs.chemmater.0c03381'},
    RefKey.RobieHemingway1995:              {'index': 60, 'name': 'Robie & Hemingway — Thermodynamic properties of minerals and related substances (USGS Bulletin 2131)', 'year': '1995', 'url': 'https://doi.org/10.3133/b2131'},
    RefKey.HollandPowell2011:               {'index': 61, 'name': 'Holland & Powell — An improved and extended internally consistent thermodynamic dataset (TC-DS633)', 'year': '2011', 'url': 'https://doi.org/10.1111/j.1525-1314.2010.00923.x'},
    RefKey.Abdul2023:                       {'index': 62, 'name': 'Abdul — Thermodynamic modelling of cement clinker systems (3rd-generation CALPHAD TDB)', 'year': '2023', 'url': 'http://www.marcusbannerman.co.uk/wahab_abdul_thesis.pdf'},
    RefKey.Mao2005:                         {'index': 63, 'name': 'Mao — Thermodynamic modelling and assessment of some alumino-silicate systems (KTH)', 'year': '2005', 'url': 'http://urn.kb.se/resolve?urn=urn:nbn:se:kth:diva-251'},
    RefKey.Pankratz1982:                    {'index': 64, 'name': 'Pankratz — Thermodynamic properties of elements and oxides (USBM Bulletin 672)', 'year': '1982'},
    RefKey.Jung2009AlTiO:                   {'index': 65, 'name': 'Jung et al. — Thermodynamic modeling of the Al2O3–Ti2O3–TiO2 system', 'year': '2009', 'url': 'https://doi.org/10.2355/isijinternational.49.1290'},
    RefKey.Malan2019:                       {'index': 66, 'name': 'Malan et al. — Phase equilibria and thermodynamic evaluation of the Fe–Ti–V–O system in air', 'year': '2019', 'url': 'https://doi.org/10.1016/j.calphad.2019.01.010'},
    RefKey.Watanabe2000:                    {'index': 67, 'name': 'Maruo / Watanabe et al. — Measurement of heat content of cuspidine (3CaO·2SiO2·CaF2)', 'year': '2000', 'url': 'https://hdl.handle.net/11094/26054'},
    RefKey.Koroleva2017:                    {'index': 68, 'name': 'Koroleva et al. — Methods for calculating and matching thermodynamic properties of silicate and borate compounds', 'year': '2017', 'url': 'https://doi.org/10.14529/chem170105'},
    RefKey.Nagai2009:                       {'index': 69, 'name': 'Nagai, Ogasawara & Maeda — Thermodynamic study of Al2O3–B2O3 (Al18B4O33)', 'year': '2009', 'url': 'https://doi.org/10.1016/j.jct.2009.06.002'},
    RefKey.Mao2006:                         {'index': 70, 'name': 'Mao et al. — Thermodynamic assessment of the CaO–Al2O3–SiO2 system', 'year': '2006', 'url': 'https://doi.org/10.1111/j.1551-2916.2005.00698.x'},
    RefKey.Yazhenskikh2007:                 {'index': 71, 'name': 'Yazhenskikh et al. — Thermodynamic assessment of alkali oxide–Al2O3–SiO2 (GTT workshop 2007)', 'year': '2007'},
    RefKey.Yazhenskikh2008:                 {'index': 72, 'name': 'Yazhenskikh et al. — Alkali-containing oxide systems (GTT workshop 2008)', 'year': '2008'},
    RefKey.Yazhenskikh2009:                 {'index': 73, 'name': 'Yazhenskikh et al. — K2O/Na2O–Al2O3–SiO2 optimisation (GTT workshop 2009)', 'year': '2009'},
    RefKey.NSRDS21:                         {'index': 74, 'name': 'Benson & O’Neal — Kinetic Data on Gas Phase Unimolecular Reactions (NSRDS-NBS 21)', 'year': '1970', 'url': 'https://nvlpubs.nist.gov/nistpubs/Legacy/NSRDS/nbsnsrds21.pdf'},
    RefKey.ICTAC2011:                       {'index': 75, 'name': 'Vyazovkin et al. — ICTAC Kinetics Committee recommendations for kinetic computations (2011)', 'year': '2011', 'url': 'https://doi.org/10.1016/j.tca.2011.03.034'},
    RefKey.ICTAC2022:                       {'index': 76, 'name': 'Vyazovkin et al. — ICTAC recommendations for thermal decomposition kinetics (2022)', 'year': '2022', 'url': 'https://doi.org/10.1016/j.tca.2022.179384'},
    RefKey.SternNSRDS7:                     {'index': 77, 'name': 'Stern & Weise — High temperature properties and decomposition of inorganic salts, Part 1, Sulfates (NSRDS-NBS 7)', 'year': '1966', 'url': 'https://nvlpubs.nist.gov/nistpubs/Legacy/NSRDS/nbsnsrds7.pdf'},
    RefKey.SternNSRDS30:                    {'index': 78, 'name': 'Stern & Weise — High temperature properties and decomposition of inorganic salts, Part 2, Carbonates (NSRDS-NBS 30)', 'year': '1969', 'url': 'https://nvlpubs.nist.gov/nistpubs/Legacy/NSRDS/nbsnsrds30.pdf'},
    RefKey.SternNitrates1972:               {'index': 79, 'name': 'Stern — High temperature properties and decomposition of inorganic salts, Part 3, Nitrates and nitrites', 'year': '1972', 'url': 'https://srd.nist.gov/jpcrdreprint/1.3253104.pdf'},
    RefKey.Nakamoto2007:                    {'index': 80, 'name': 'Nakamoto et al. — Viscosities of aluminosilicate melts containing alkali oxides (ISIJ Int. 47(10))', 'year': '2007', 'url': 'https://doi.org/10.2355/isijinternational.47.1409'},
    RefKey.Nakamoto2009:                    {'index': 81, 'name': 'Nakamoto et al. — Viscosity of molten aluminosilicate containing CaF₂ (ISIJ Int. 49(3))', 'year': '2009', 'url': 'https://doi.org/10.2355/isijinternational.49.343'},
    RefKey.Iida2000:                        {'index': 82, 'name': 'Iida et al. — Viscosity prediction of blast-furnace type slags (ISIJ Int. 40 S110)', 'year': '2000', 'url': 'https://doi.org/10.2355/isijinternational.40.Suppl_S110'},
    RefKey.Kekkonen2012:                    {'index': 83, 'name': 'Kekkonen et al. — Viscosity models for molten slags (Aalto ST 12/2012)', 'year': '2012', 'url': 'https://aaltodoc.aalto.fi/handle/123456789/5205'},
    RefKey.Liu2019:                         {'index': 84, 'name': 'Liu et al. — Viscosity of stainless steelmaking slags (ISIJ Int. 59(3))', 'year': '2019', 'url': 'https://doi.org/10.2355/isijinternational.ISIJINT-2018-558'},
    RefKey.Kalicka2009:                     {'index': 85, 'name': 'Kalicka et al. — Iida model for Al₂O₃–Cr₂O₃–CaO–CaF₂ slag viscosity', 'year': '2009', 'url': 'https://doi.org/10.2478/v10172-009-0001-4'},
    RefKey.ConcentrativePropertiesHandbook: {'index': 86, 'name': 'Wolf — Concentrative properties of aqueous solutions (20 °C table)', 'year': '1966'},
    RefKey.FrenchHamill1929:                {'index': 87, 'name': 'French & Hamill — Hot aqueous solutions for quenching steels', 'year': '1929'},
    RefKey.Grabov2014:                      {'index': 88, 'name': 'Grabov, Moskalenko & Grabova — Cooling in geo-mineral (bischofite) solutions', 'year': '2014'},
    RefKey.KobaskoHtFundamentals:           {'index': 89, 'name': 'Kobasko — Heat transfer fundamentals concerning quenching in cold fluids', 'year': '2023', 'url': 'https://doi.org/10.5772/intechopen.113240'},
    RefKey.Kobasko2022Contemporary:         {'index': 90, 'name': 'Kobasko — Contemporary methods of super-strong materials via intense quench', 'year': '2022'},
    RefKey.RussianPhaseEquilibriaHandbook:  {'index': 91, 'name': 'Kirgintsev, Trushnikova & Lavrentieva — Solubility of inorganic substances in water', 'year': '1972'},
    RefKey.Conde2014:                       {'index': 92, 'name': 'Conde Engineering — Aqueous LiCl and CaCl₂ property formulations', 'year': '2014'},
    RefKey.Kutateladze1979:                 {'index': 93, 'name': 'Кутателадзе С. С. — Основы теории теплообмена, 1979', 'year': '1979'},
    RefKey.KobaskoIq2Salt:                  {'index': 94, 'name': 'Kobasko et al. — Intensive quenching of tools in water salt solutions (IQ-2)', 'year': '2011'},
    RefKey.Kobasko2022Powder:               {'index': 95, 'name': 'Kobasko — Basics of quench hardening of powder materials and irons', 'year': '2022'},
}
