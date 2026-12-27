"""OCR job catalog for the quench / salt-solution source pool.

Refs:
  Pick-list item ids: docs/plans/QUENCH_SOURCE_PICKLIST.md
  File map: tmp/source_pool_register.md

Large handbooks (400+ pages) are catalogued but not in the default
``PRIORITY_ORDER`` batch — run them explicitly with ``--job``.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class OcrJob:
    """One source file (or ordered image set) → OCR report directory."""

    job_id: str
    pick_list: str
    ref: str
    source_rel: str
    pages: tuple[int, ...]
    note: str = ""
    # Extra raster pages for multi-image scans (relative to tmp/sources).
    image_rels: tuple[str, ...] = ()
    skip_reason: str = ""


def _range(n: int) -> tuple[int, ...]:
    return tuple(range(1, n + 1))


# Conde: PDF page = printed page + 2. Correlation coefficient pages only
# (SLE/VLE/ρ/σ/μ/k/cp). Not the full 31-page report.
_A1 = OcrJob(
    job_id="a1-conde",
    pick_list="A1",
    ref="Conde2014",
    source_rel="solution/transport-models/Aqueous LiCl and CaCl2 property formulations (Conde 2014).pdf",
    pages=(6, 8, 11, 12, 13, 14, 15, 16, 17, 18),
    note=(
        "Conde 2014 correlation pages only: Tables 1–2 SLE (p6), Table 3 VLE (p8), "
        "Tables 4–5 density (p11), Table 6 σ (p12), Table 7 μ (p13–14), "
        "Tables 8–9 k (p15–16), Cp general form (p17), Table 10 cp (p18)"
    ),
)
# Handbook 20 °C table: first-solution salt rows only (not all 66 solutes).
_A2 = OcrJob(
    job_id="a2-concentrative-properties",
    pick_list="A2",
    ref="ConcentrativePropertiesHandbook",
    source_rel="solution/transport-models/Concentrative properties of aqueous solutions (Wolf 1966).pdf",
    pages=(4, 11, 21, 22),
    note=(
        "20 °C concentrative properties: CaCl₂ (p4), LiCl+MgCl₂ (p11), "
        "NaCl (p21), NaNO₃ (p22)"
    ),
)
_A3_CACL2 = OcrJob(
    job_id="a3-cacl2-diagram",
    pick_list="A3",
    ref="RussianPhaseEquilibriaHandbook",
    source_rel="solution/phase-diagrams/CaCl2-H2O diagram (Киргинцев, Трушникова, Лаврентьева 1972).png",
    pages=(1,),
    note="CaCl₂–H₂O phase diagram scan",
)
_A3_MGCL2 = OcrJob(
    job_id="a3-mgcl2-diagram",
    pick_list="A3",
    ref="RussianPhaseEquilibriaHandbook",
    source_rel="solution/phase-diagrams/MgCl2-H2O diagram (Киргинцев, Трушникова, Лаврентьева 1972).png",
    pages=(1,),
    note="MgCl₂–H₂O phase diagram scan",
)
_A3_BOOK = OcrJob(
    job_id="a3-solubility-handbook",
    pick_list="A3",
    ref="RussianPhaseEquilibriaHandbook",
    source_rel=(
        "solution/phase-diagrams/Растворимость неорганических веществ "
        "(Киргинцев, Трушникова, Лаврентьева 1972).djvu"
    ),
    pages=_range(248),
    note="Russian inorganic solubility handbook (248 pp) — run explicitly",
)
_A4 = OcrJob(
    job_id="a4-radebe-mgcl2",
    pick_list="A4",
    ref="Radebe2026",
    source_rel=(
        "solution/phase-diagrams/Magnesium chloride saltwater solutions "
        "(Radebe, Sekele, Ndanduleni 2026).pdf"
    ),
    pages=(4, 7, 8, 9),
    note="MgCl₂ PCM: methods + DSC / phase results (not full 17 pp)",
)
_A5 = OcrJob(
    job_id="a5-petrash-p46",
    pick_list="A5",
    ref="Petrash1959",
    source_rel="quenching/salt-cooling-curves/Охлаждение в растворах солей (Петраш 1959) p46.png",
    pages=(1,),
    note="Petrash 1959 p.46 properties / solubility (single PNG)",
)
_B12 = OcrJob(
    job_id="b12-petrash-cooling-rates",
    pick_list="B12",
    ref="Petrash1959",
    source_rel="quenching/salt-cooling-curves/Охлаждение в растворах солей (Петраш 1959) p49.png",
    pages=(1,),
    note="Petrash 1959 p.49 cooling-rate figures (single PNG)",
)
_B5 = OcrJob(
    job_id="b5-bubble-dynamics",
    pick_list="B5",
    ref="Maniruzzaman2001",
    source_rel=(
        "quenching/kobasko-heat-transfer/Bubble dynamics during quenching of steel "
        "(Maniruzzaman, Sisson 2001).pdf"
    ),
    pages=(3, 4, 5),
    note="Boiling / film-boiling correlation pages (theory; few constants)",
)
_B6 = OcrJob(
    job_id="b6-kobasko-ht-fundamentals",
    pick_list="B6",
    ref="KobaskoHtFundamentals",
    source_rel=(
        "quenching/kobasko-heat-transfer/Heat transfer fundamentals concerning "
        "quenching in cold fluids (Kobasko 2023).pdf"
    ),
    pages=(3, 4, 5, 11, 12, 13, 15, 16),
    note=(
        "Tables 1–3 HTC/qcr; Fig.7+Table6 Ω(Bi); Table7 nucleate HTC; "
        "Tables 8–9 Kn/K (not full 20 pp)"
    ),
)
_B7 = OcrJob(
    job_id="b7-iq2-salt-solutions",
    pick_list="B7",
    ref="KobaskoIq2Salt",
    source_rel=(
        "quenching/intensive-quenching/Intensive quenching of tools in water salt "
        "solutions (Kobasko, Moskalenko, Mazurenko 2011).pdf"
    ),
    pages=(2, 3, 4),
    note="Fig.1 q_cr1 vs NaCl/LiCl concentration; cooling-rate figs; Table 1–2",
)
_B8A = OcrJob(
    job_id="b8-basics-powder",
    pick_list="B8",
    ref="Kobasko2022Powder",
    source_rel=(
        "quenching/kobasko-heat-transfer/Basics of quench process hardening of "
        "powder materials (Kobasko 2022).pdf"
    ),
    pages=(3, 5, 6, 7, 8),
    note="ϑ/τ_nb eqs + Table V Ms vs C + cooling curves + worked example",
)
_B8B = OcrJob(
    job_id="b8-contemporary-methods",
    pick_list="B8",
    ref="Kobasko2022Contemporary",
    source_rel=(
        "quenching/kobasko-heat-transfer/Contemporary methods of super strong "
        "materials design (Kobasko 2022).pdf"
    ),
    pages=(2, 3, 4),
    note="Ω/k_F / Ms / worked design pages",
)
_B9 = OcrJob(
    job_id="b9-polymeric-layer",
    pick_list="B9",
    ref="Kobasko2022Polymer",
    source_rel=(
        "quenching/kobasko-heat-transfer/An insulating surface polymeric layer "
        "during quenching (Kobasko 2022).pdf"
    ),
    pages=_range(19),
)
_B10 = OcrJob(
    job_id="b10-french-hamill",
    pick_list="B10",
    ref="FrenchHamill1929",
    source_rel=(
        "quenching/salt-cooling-curves/Hot aqueous solutions for the quenching of "
        "steels (French, Hamill 1929).pdf"
    ),
    pages=(4, 5, 7, 8, 16),
    note="Cooling-curve figs + Table 2 cooling times + Table 3 liquid ranking",
)
_B11 = OcrJob(
    job_id="b11-grabov-brines",
    pick_list="B11",
    ref="Grabov2014",
    source_rel=(
        "quenching/salt-cooling-curves/Охлаждение в геоминеральных растворах "
        "(Грабов, Москаленко, Грабова 2014).pdf"
    ),
    pages=(2, 4),
    note="Table 1 brine composition + Table 2 cooling times (image-check headers)",
)
_KOBASKO_SCAN = "Закалка стали в жидких средах под давлением (Кобаско 1980)"
_B13 = OcrJob(
    job_id="b13-kobasko-cacl2-scans",
    pick_list="B13",
    ref="KobaskoRussianMonograph",
    source_rel=f"quenching/salt-cooling-curves/{_KOBASKO_SCAN} 01.png",
    pages=_range(17),
    image_rels=tuple(
        f"quenching/salt-cooling-curves/{_KOBASKO_SCAN} {i:02d}.png" for i in range(1, 18)
    ),
    note="17 scanned monograph pages as ordered PNGs",
)
_B14 = OcrJob(
    job_id="b14-guseynov",
    pick_list="B14",
    ref="Guseynov2006",
    source_rel=(
        "quenching/intensive-quenching/Mathematical models with a nonlinear "
        "boundary condition (Guseynov, Kobasko, Buikis 2006).pdf"
    ),
    pages=_range(14),
)
_B15 = OcrJob(
    job_id="b15-intensive-quenching-processes",
    pick_list="B15",
    ref="RimshansKobasko",
    source_rel=(
        "quenching/intensive-quenching/Intensive quenching processes "
        "(Rimshans, Kobasko, Guseynov 2012).pdf"
    ),
    pages=_range(17),
    note="Composite file — leading pages are unrelated FEM paper",
)
_B16A = OcrJob(
    job_id="b16-liscic",
    pick_list="B16",
    ref="Liscic2008",
    source_rel="quenching/intensive-quenching/Intensive quenching technology (Liščić 2008).pdf",
    pages=_range(25),
)
_B16B = OcrJob(
    job_id="b16-aronov-application",
    pick_list="B16",
    ref="AronovKobaskoPowell2001",
    source_rel=(
        "quenching/intensive-quenching/Application of intensive quenching methods "
        "for steel parts (Aronov, Kobasko, Powell 2001).pdf"
    ),
    pages=_range(7),
)
_B16C = OcrJob(
    job_id="b16-worldwide-iq",
    pick_list="B16",
    ref="Kobasko2001Worldwide",
    source_rel="quenching/intensive-quenching/Worldwide use of intensive quenching (Kobasko 2001).pdf",
    pages=_range(9),
)
_B17A = OcrJob(
    job_id="b17-nanofluids",
    pick_list="B17",
    ref="DolinskyNanofluids",
    source_rel=(
        "quenching/oils-and-process/Cooling intensity of micro and nanofluids "
        "(Dolinsky, Moskalenko, Grabova 2012).pdf"
    ),
    pages=_range(6),
)
_B17B = OcrJob(
    job_id="b17-korad-low-carbon",
    pick_list="B17",
    ref="Korad2011",
    source_rel=(
        "quenching/oils-and-process/Improving quench hardening of low carbon steel "
        "(Korad, Polboon, Chumchery 2011).pdf"
    ),
    pages=_range(8),
)
_B20 = OcrJob(
    job_id="b20-brito-vegetable-oils",
    pick_list="B20",
    ref="BritoRamosResende2019",
    source_rel=(
        "quenching/oils-and-process/Experimental investigation of cooling behavior "
        "and residual stresses for quenching (Brito, Ramos, Resende 2019).pdf"
    ),
    pages=(6, 7, 8),
    note=(
        "Born-digital accepted manuscript. Materials and oil Table 1 (p6), "
        "probe geometry and quench conditions (p7–8)."
    ),
)
_A6A = OcrJob(
    job_id="a6-ua20154",
    pick_list="A6",
    ref="PatentUa20154",
    source_rel="quenching/patents/UA20154_NaCl.pdf",
    pages=_range(8),
)
_A6B = OcrJob(
    job_id="a6-ua20904",
    pick_list="A6",
    ref="PatentUa20904",
    source_rel="quenching/patents/UA20904_NaCl.pdf",
    pages=_range(8),
)
_A6C = OcrJob(
    job_id="a6-ua432",
    pick_list="A6",
    ref="PatentUa432",
    source_rel="quenching/patents/UA432_bischofite.pdf",
    pages=_range(1),
)
_A6D = OcrJob(
    job_id="a6-ua3591",
    pick_list="A6",
    ref="PatentUa3591",
    source_rel="quenching/patents/SU1576578_heat_treatment.pdf",
    pages=_range(8),
)
_B2 = OcrJob(
    job_id="b2-mikheev",
    pick_list="B2",
    ref="Mikheev1977",
    source_rel="thermal-exchange/boiling/Основы теплопередачи (Михеев, Михеева 1977).pdf",
    pages=_range(353),
    note="Boiling ch. 4 constants promoted (G6); full book otherwise on demand",
)
_B1 = OcrJob(
    job_id="b1-kutateladze-1979",
    pick_list="B1",
    ref="Kutateladze1979",
    source_rel="thermal-exchange/boiling/Основы теории теплообмена (Кутателадзе 1979).djvu",
    pages=_range(417),
    note="Full book 417 pp — ch. 21–22 boiling constants promoted (G6)",
)
_B3 = OcrJob(
    job_id="b3-kutateladze-borishanskiy",
    pick_list="B3",
    ref="KutateladzeBorishanskiy1958",
    source_rel=(
        "thermal-exchange/heat-transfer-handbooks/Справочник по теплотехнике "
        "(Кутателадзе, Боришанский 1958).djvu"
    ),
    pages=_range(418),
    note="Full handbook 418 pp — no text layer; run explicitly",
)
_B4 = OcrJob(
    job_id="b4-kondratiev",
    pick_list="B4",
    ref="Kondratiev1954",
    source_rel="thermal-exchange/regular-regime/Регулярный тепловой режим (Кондратьев 1954).djvu",
    pages=_range(407),
    note="Full book 407 pp — run explicitly",
)
_B18A = OcrJob(
    job_id="b18-zakharchenko",
    pick_list="B18",
    ref="Zakharchenko2014",
    source_rel=(
        "quenching/oils-and-process/Ускоренное охлаждение рельсовых накладок "
        "(Захарченко 2014).pdf"
    ),
    pages=_range(136),
    note="Thesis — not salt-solution primary; run explicitly",
)
_B18B = OcrJob(
    job_id="b18-oil-contamination",
    pick_list="B18",
    ref="QuenchOilContamination",
    source_rel="quenching/oils-and-process/Salt bath quenching (Dubal 1999).pdf",
    pages=_range(7),
)
_B18C = OcrJob(
    job_id="b18-segerberg",
    pick_list="B18",
    ref="Segerberg2001",
    source_rel="quenching/oils-and-process/Heat treating R&D in Sweden (Segerberg 2001).pdf",
    pages=_range(8),
)
_WANG = OcrJob(
    job_id="wang-anderko-2012",
    pick_list="solutions",
    ref="WangAnderko2012",
    source_rel=(
        "solution/transport-models/Modeling thermal conductivity of electrolyte "
        "mixtures (Wang, Anderko 2012).pdf"
    ),
    pages=_range(26),
    note="Full paper. Tables 3–5 are drawn rotated on upright pages.",
)
_MAGOMEDOV = OcrJob(
    job_id="magomedov-1998",
    pick_list="solutions",
    ref="Magomedov1998",
    source_rel=(
        "solution/transport-models/Теплопроводность водных растворов неорганических "
        "веществ (Магомедов 1998).pdf"
    ),
    pages=_range(7),
    note="Scan. Text layer is not usable for the equations.",
)
_MOHAMAD = OcrJob(
    job_id="mohamad-jawad-2022",
    pick_list="solutions",
    ref="MohamadJawad2022",
    source_rel=(
        "solution/transport-models/Thermal conductivity of highly mineralized water "
        "(Mohamad, Jawad, Grimaldo Guerrero 2022).pdf"
    ),
    pages=_range(16),
    note="Born-digital. Footnote marks sit on Table 1 coefficients.",
)
_U8 = OcrJob(
    job_id="u8-nan02-wrong-content",
    pick_list="U8",
    ref="MissingNaNO2HtcPaper",
    source_rel=(
        "quenching/rejected/Effect of oil condition on pinion gear distortion "
        "(Ferguson, MacKenzie 2012).pdf"
    ),
    pages=_range(8),
    skip_reason="File content is wrong paper (ASM 2012 gear-pinion); real NaNO₂ source missing",
    note="Do not use for NaNO₂ data",
)

OCR_JOBS: dict[str, OcrJob] = {
    j.job_id: j
    for j in (
        _A1,
        _A2,
        _A3_CACL2,
        _A3_MGCL2,
        _A3_BOOK,
        _A4,
        _A5,
        _B12,
        _B5,
        _B6,
        _B7,
        _B8A,
        _B8B,
        _B9,
        _B10,
        _B11,
        _B13,
        _B14,
        _B15,
        _B16A,
        _B16B,
        _B16C,
        _B17A,
        _B17B,
        _B20,
        _A6A,
        _A6B,
        _A6C,
        _A6D,
        _B18B,
        _B18C,
        _WANG,
        _MAGOMEDOV,
        _MOHAMAD,
        _U8,
        _B1,
        _B2,
        _B3,
        _B4,
        _B18A,
    )
}

# Default sequential batch: high-value papers/images under ~40 pages (not giant books).
PRIORITY_ORDER: tuple[str, ...] = (
    "a1-conde",
    "a2-concentrative-properties",
    "a3-cacl2-diagram",
    "a3-mgcl2-diagram",
    "a4-radebe-mgcl2",
    "a5-petrash-p46",
    "b12-petrash-cooling-rates",
    "b5-bubble-dynamics",
    "b6-kobasko-ht-fundamentals",
    "b7-iq2-salt-solutions",
    "b8-basics-powder",
    "b8-contemporary-methods",
    "b10-french-hamill",
    "b11-grabov-brines",
    "b13-kobasko-cacl2-scans",
    "b14-guseynov",
    "b9-polymeric-layer",
    "b15-intensive-quenching-processes",
    "b16-liscic",
    "b16-aronov-application",
    "b16-worldwide-iq",
    "b17-nanofluids",
    "b17-korad-low-carbon",
    "a6-ua20154",
    "a6-ua20904",
    "a6-ua432",
    "a6-ua3591",
    "b18-oil-contamination",
    "b18-segerberg",
)
