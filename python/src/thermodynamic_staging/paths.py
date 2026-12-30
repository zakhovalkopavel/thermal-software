"""Paths for minerals thermochemical sources and processed outputs."""

from __future__ import annotations

from pathlib import Path


def repo_root() -> Path:
    here = Path(__file__).resolve()
    for parent in here.parents:
        if (parent / "shared").is_dir() and (
            (parent / "python").is_dir() or parent.name == "app"
        ):
            return parent
    return Path("/app")


def sources_dir(root: Path | None = None) -> Path:
    root = root or repo_root()
    return root / "shared" / "sources" / "minerals-thermodynamic"


def out_dir(root: Path | None = None) -> Path:
    root = root or repo_root()
    return root / "shared" / "processed" / "minerals-thermodynamic"


def report_dir(root: Path | None = None) -> Path:
    root = root or repo_root()
    if (root / "reports").is_dir() and not (root / "tmp" / "reports" / "python").is_dir():
        return root / "reports" / "minerals-thermodynamic"
    return root / "tmp" / "reports" / "python" / "minerals-thermodynamic"


# Shared minerals pool first; tmp similarity groups after the source reorg.
_TMP_GROUPS = ("physical-properties/minerals", "melts/oxide-melt-assessments")
_JOB_GROUP = {
    "usgs-bulletin-2131": "physical-properties/minerals",
    "pankratz-1982": "physical-properties/minerals",
    "holland-powell-2011": "physical-properties/minerals",
    "yazhenskikh-2007": "melts/oxide-melt-assessments",
    "yazhenskikh-2008": "melts/oxide-melt-assessments",
    "yazhenskikh-2009": "melts/oxide-melt-assessments",
    "jung-2009": "melts/oxide-melt-assessments",
    "malan-2019": "melts/oxide-melt-assessments",
    "mao-2006-cas": "melts/oxide-melt-assessments",
    "koroleva-2017": "melts/oxide-melt-assessments",
    "abdul-2023-ccr": "melts/oxide-melt-assessments",
    "abdul-2023": "melts/oxide-melt-assessments",
    "mao-papers": "melts/oxide-melt-assessments",
    "mao-2005": "physical-properties/minerals",
    "watanabe-cuspidine": "physical-properties/minerals",
    "nagai-2009": "physical-properties/minerals",
}
_TMP_SOURCE_REL = {
    "hp633ver.dat": "physical-properties/minerals/hp633ver.dat",
    "wahab_abdul_thesis.pdf": (
        "melts/oxide-melt-assessments/Thermodynamic modelling of Portland cement clinker (Abdul 2023).pdf"
    ),
    "Thermodynamic modelling of Portland cement clinker (Abdul 2023).pdf": (
        "melts/oxide-melt-assessments/Thermodynamic modelling of Portland cement clinker (Abdul 2023).pdf"
    ),
    "Phase equilibria and thermodynamic evaluation of the Fe-Ti-V-O system in air.pdf": (
        "melts/oxide-melt-assessments/Fe-Ti-V-O system in air (Malan, Akdogan, Taskinen 2019).pdf"
    ),
    "Fe-Ti-V-O system in air (Malan, Akdogan, Taskinen 2019).pdf": (
        "melts/oxide-melt-assessments/Fe-Ti-V-O system in air (Malan, Akdogan, Taskinen 2019).pdf"
    ),
    "Measurement of Heat Content of Cuspidine (3CaO・2Si02・CaF2).pdf": (
        "physical-properties/minerals/Measurement of heat content of cuspidine (Maruo, Iyama, Suehiro 2000).pdf"
    ),
    "Measurement of heat content of cuspidine (Maruo, Iyama, Suehiro 2000).pdf": (
        "physical-properties/minerals/Measurement of heat content of cuspidine (Maruo, Iyama, Suehiro 2000).pdf"
    ),
    "j.jct.2009.06.002.json": (
        "physical-properties/minerals/Thermodynamic study of Al2O3-B2O3 (Nagai, Ogasawara, Maeda 2009).json"
    ),
    "Thermodynamic study of Al2O3-B2O3 (Nagai, Ogasawara, Maeda 2009).json": (
        "physical-properties/minerals/Thermodynamic study of Al2O3-B2O3 (Nagai, Ogasawara, Maeda 2009).json"
    ),
    "mao-papers/Mao_2606.pdf": (
        "melts/oxide-melt-assessments/Thermodynamic assessment of the CaO-Al2O3-SiO2 system "
        "(Mao, Hillert, Selleby 2006).pdf"
    ),
    "Thermodynamic assessment of the CaO-Al2O3-SiO2 system (Mao, Hillert, Selleby 2006).pdf": (
        "melts/oxide-melt-assessments/Thermodynamic assessment of the CaO-Al2O3-SiO2 system "
        "(Mao, Hillert, Selleby 2006).pdf"
    ),
    "1-s2.0-S0008884623002235-main.pdf": (
        "melts/oxide-melt-assessments/CaO-SiO2 assessment using 3rd generation CALPHAD "
        "(Abdul, Mawalala, Pisch 2023).pdf"
    ),
    "CaO-SiO2 assessment using 3rd generation CALPHAD (Abdul, Mawalala, Pisch 2023).pdf": (
        "melts/oxide-melt-assessments/CaO-SiO2 assessment using 3rd generation CALPHAD "
        "(Abdul, Mawalala, Pisch 2023).pdf"
    ),
}


def source_file(rel: str, root: Path | None = None) -> Path:
    """One minerals source: shared pool, then tmp/sources/<topic>/<group>/."""
    root = root or repo_root()
    shared = sources_dir(root) / rel
    if shared.is_file():
        return shared
    mapped = _TMP_SOURCE_REL.get(rel, rel)
    tmp = tmp_sources_root(root) / mapped
    if tmp.is_file():
        return tmp
    name = Path(rel).name
    for group in _TMP_GROUPS:
        cand = tmp_sources_root(root) / group / name
        if cand.is_file():
            return cand
    return shared


def job_pdf_path(job_id: str, pdf_rel: str, root: Path | None = None) -> Path:
    """Catalog PDF: shared path, then the matching tmp source folder."""
    root = root or repo_root()
    shared = root / pdf_rel
    if shared.is_file():
        return shared
    local = source_job_dir(job_id, root) / Path(pdf_rel).name
    if local.is_file():
        return local
    return shared


def tmp_sources_root(root: Path | None = None) -> Path:
    root = root or repo_root()
    host = root / "tmp" / "sources"
    if host.is_dir():
        return host
    mounted = Path("/app/tmp/sources")
    if mounted.is_dir():
        return mounted
    return host


def ocr_job_dir(job_id: str, root: Path | None = None) -> Path:
    """Surya dumps for one thermochemical source under its similarity group."""
    group = _JOB_GROUP.get(job_id, "physical-properties/minerals")
    return tmp_sources_root(root) / group / "OCR" / job_id


def source_job_dir(job_id: str, root: Path | None = None) -> Path:
    """Similarity group folder that holds the job PDF."""
    group = _JOB_GROUP.get(job_id, "physical-properties/minerals")
    return tmp_sources_root(root) / group


def ocr_write_target(job_id: str, root: Path | None = None) -> tuple[Path, str]:
    """Group folder and dump dirname so page-ocr writes ``group/OCR/<job_id>/``."""
    dump = ocr_job_dir(job_id, root)
    return dump.parent.parent, f"{dump.parent.name}/{dump.name}"
