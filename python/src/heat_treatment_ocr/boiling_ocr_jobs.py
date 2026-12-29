"""heat_treatment_ocr.boiling_ocr_jobs — OCR catalog of the selected boiling papers.

``BOILING_ORDER`` follows the processing order of the December 2026 triage:
film collapse in water, oils, salt solutions, full boiling curves, reviews.
Papers are read in full. The three long sources (Plummer 1973, Kalinin 1987,
Jordan 1969) list only pages with equations, tables, and nomenclature; read any
other page with ``--job <id> --page <n>``.

Russian books of the same group are not listed: they use Chandra
(docs/scripts/OCR_POLICY.md).
"""

from __future__ import annotations

from heat_treatment_ocr.ocr_job import OcrJob

_GROUP = "thermal-exchange/boiling"


def _range(first: int, last: int) -> tuple[int, ...]:
    return tuple(range(first, last + 1))


def _job(job_id: str, ref: str, file_name: str, pages: tuple[int, ...], note: str) -> OcrJob:
    return OcrJob(
        job_id=job_id,
        pick_list="boil",
        ref=ref,
        source_rel=f"{_GROUP}/{file_name}",
        pages=pages,
        note=note,
    )


_JOBS: tuple[OcrJob, ...] = (
    # Film-collapse temperature, mainly water
    _job(
        "carbajo-1985",
        "Carbajo1985",
        "A study on the rewetting temperature (Carbajo 1985).pdf",
        _range(1, 32),
        "Tables 2–4, 6, 7: film-collapse data by wall and fluid",
    ),
    _job(
        "dhir-1979",
        "Dhir1979",
        "Minimum film boiling temperature as a criterion for molten metal-coolant interactions "
        "(Dhir 1979).pdf",
        _range(1, 9),
        "T_min against subcooling for metal spheres in water",
    ),
    _job(
        "sakurai-shiotsu-hata-1990",
        "SakuraiShiotsuHata1990",
        "Effect of system pressure on minimum film boiling temperature for various liquids "
        "(Sakurai, Shiotsu, Hata 1990).pdf",
        _range(1, 8),
        "Correlation (1)–(2) with wall properties and pressure",
    ),
    _job(
        "yao-henry-1978",
        "YaoHenry1978",
        "An investigation of the minimum film boiling temperature on horizontal surfaces "
        "(Yao, Henry 1978).pdf",
        _range(1, 8),
        "Table 3: minimum heat fluxes, water and ethanol",
    ),
    _job(
        "olek-zvirin-elias-1991",
        "OlekZvirinElias1991",
        "A simple correlation for the minimum film boiling temperature (Olek, Zvirin, Elias 1991).pdf",
        _range(1, 2),
        "Table of 17 liquids; it continues in boyd-1991",
    ),
    _job(
        "boyd-1991",
        "Boyd1991",
        "Critical heat flux and heat transfer transition for subcooled flow boiling (Boyd 1991).pdf",
        (1,),
        "Page 1 only: rest of the Olek, Zvirin, Elias 1991 table",
    ),
    _job(
        "pronko-bulanova-1978",
        "PronkoBulanova1978",
        "Experimental investigation of the thermodynamic crisis of film boiling "
        "(Pronko, Bulanova 1978).pdf",
        _range(1, 6),
        "Cited in the Leidenfrost gate document",
    ),
    _job(
        "plummer-iloeje-griffith-1973",
        "PlummerIloejeGriffith1973",
        "A study of post critical heat flux heat transfer in a forced convection system "
        "(Plummer, Iloeje, Griffith 1973).pdf",
        (4, 10, 11, *_range(17, 19), *_range(24, 34), 42, 43, *_range(49, 52), 67, 68),
        "Nomenclature, minimum-point chapter, Tables 1–2 (not all 114 pp)",
    ),
    # Quenching oils
    _job(
        "simencio-otero-viscaino-xu-2018",
        "SimencioOteroViscainoXu2018",
        "Quenchant cooling curves, rewetting, and surface heat flux properties of vegetable oils "
        "(Simencio Otero, Viscaino, Xu 2018).pdf",
        _range(1, 29),
        "Tables 1, 3, 4: oil properties, cooling parameters, peak heat flux",
    ),
    _job(
        "simencio-canale-2016",
        "SimencioCanale2016",
        "Stabilization of vegetable oil-based quenchants (Simêncio, Simencio Otero, Canale 2016).pdf",
        _range(1, 9),
        "Tables 4–5: viscosity and cooling parameters",
    ),
    _job(
        "kobasko-de-souza-canale-2010",
        "KobaskoDeSouzaCanale2010",
        "Vegetable oil quenchants - calculation and comparison of the cooling properties "
        "(Kobasko, de Souza, Canale 2010).pdf",
        _range(1, 12),
        "Tables 2–3: viscosity, cooling parameters, HTC at 700 and 450 °C",
    ),
    _job(
        "kanamori-ju-2020",
        "KanamoriJu2020",
        "Identification of heat transfer coefficients and quenching distortions on disk probe "
        "(Kanamori, Ju 2020).pdf",
        _range(1, 9),
        "h(T) of a commercial oil on a disk probe",
    ),
    _job(
        "ma-varde-takahashi-2003",
        "MaVardeTakahashi2003",
        "Quenching - understanding, controlling and optimizing the process "
        "(Ma, Varde, Takahashi 2003).pdf",
        _range(1, 6),
        "h(T) of mineral oil T-7-A for several probes",
    ),
    # Salt solutions and critical heat flux
    OcrJob(
        job_id="lozano-2015",
        pick_list="B21",
        ref="LozanoMartinezCazares2015",
        source_rel=(
            "quenching/salt-cooling-curves/Estimation of Transient Temperature Distribution "
            "during Quenching via a Parabolic Model "
            "(Lozano, Martinez-Cazares, Mercado-Solis 2015).pdf"
        ),
        pages=_range(1, 9),
        note="Water, NaNO₂ solutions, canola oil; curves still need digitising",
    ),
    _job(
        "kobasko-aronov-powell-2010",
        "KobaskoAronovPowell2010",
        "Critical heat flux densities and their impact on distortion of steel parts "
        "(Kobasko, Aronov, Powell 2010).pdf",
        _range(1, 7),
        "Table 4: CHF of NaCl, NaOH, CaCl₂ solutions; Tables 1–2 are calculated",
    ),
    _job(
        "bui-dhir-1985",
        "BuiDhir1985",
        "Transition boiling heat transfer on a vertical surface (Bui, Dhir 1985).pdf",
        _range(1, 8),
        "Saturated water on vertical copper; surface state effects",
    ),
    # Complete boiling curves
    _job(
        "hesse-1973",
        "Hesse1973",
        "Heat transfer in nucleate boiling, maximum heat flux and transition boiling (Hesse 1973).pdf",
        _range(1, 18),
        "Tables 1–3 (pp. 14–17): q and ΔT for R114, R12, R113",
    ),
    _job(
        "ramilison-lienhard-1987",
        "RamilisonLienhard1987",
        "Transition boiling heat transfer and the film transition regime (Ramilison, Lienhard 1987).pdf",
        _range(1, 7),
        "Tables 1–2 (p. 4); the text layer is scrambled",
    ),
    # Formula reviews
    _job(
        "kalinin-berlin-kostiouk-1987",
        "KalininBerlinKostiouk1987",
        "Transition boiling heat transfer (Kalinin, Berlin, Kostiouk 1987).pdf",
        (*_range(7, 13), 15, 16, *_range(18, 23), 49, *_range(67, 80)),
        "Equations and Table I (not all 83 pp)",
    ),
    _job(
        "jordan-1969",
        "Jordan1969",
        "Film and transition boiling (Jordan 1969).pdf",
        (
            7, 8, 12, 14, 18, 19, *_range(23, 26), *_range(29, 34), 36, *_range(38, 40), 42,
            *_range(55, 61), *_range(64, 71),
        ),
        "Film boiling equations, minimum heat flux, nomenclature (not all 74 pp)",
    ),
    _job(
        "peterson-bajorek-2002",
        "PetersonBajorek2002",
        "Experimental Investigation of Minimum Film Boiling Temperature for Vertical "
        "Cylinders at Elevated Pressure (Peterson, Bajorek 2002).pdf",
        _range(1, 10),
        "Berenson, Henry and Peterson–Bajorek T_min equations (all 10 pp)",
    ),
    _job(
        "iloeje-plummer-rohsenow-1975",
        "IloejePlummerRohsenow1975",
        "An Investigation of the Collapse and Surface Rewet in Film Boiling in Forced "
        "Vertical Flow (Iloeje, Plummer, Rohsenow 1975).pdf",
        _range(1, 7),
        "Forced-flow ΔT_min correlation, eqs. (5)–(6) (all 7 pp)",
    ),
    _job(
        "ahmad-meyer-hartwig-mudawar-2024",
        "AhmadMeyerHartwigMudawar2024",
        "Development of new universal correlations for minimum heat flux point "
        "(Ahmad, Mayer, Hartwig, Mudawar 2024).pdf",
        _range(1, 25),
        "Cryogen T_min and q_min, eqs. (3)–(8); usable for He, H₂, N₂, Ar (all 25 pp)",
    ),
)

BOILING_OCR_JOBS: dict[str, OcrJob] = {job.job_id: job for job in _JOBS}
BOILING_ORDER: tuple[str, ...] = tuple(BOILING_OCR_JOBS)
