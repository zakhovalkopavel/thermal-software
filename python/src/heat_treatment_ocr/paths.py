"""Paths for heat-treatment source OCR (tmp pool → OCR dumps beside sources)."""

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


def sources_root(root: Path | None = None) -> Path:
    """Host/container path to untracked source pool."""
    root = root or repo_root()
    host = root / "tmp" / "sources"
    if host.is_dir():
        return host
    mounted = Path("/app/tmp/sources")
    if mounted.is_dir():
        return mounted
    return host


# OCR dumps live under the similarity group: tmp/sources/<topic>/<group>/OCR/<source-id>
OCR_JOB_REL: dict[str, str] = {
    "a1-conde": "solutions/transport-models/OCR/conde-2014",
    "a2-concentrative-properties": "solutions/transport-models/OCR/concentrative-properties",
    "a3-cacl2-diagram": "solutions/phase-diagrams/OCR/cacl2-diagram",
    "a3-mgcl2-diagram": "solutions/phase-diagrams/OCR/mgcl2-diagram",
    "a3-solubility-handbook": "solutions/phase-diagrams/OCR/solubility-handbook",
    "a4-radebe-mgcl2": "solutions/phase-diagrams/OCR/radebe-mgcl2",
    "a5-petrash-p46": "quenching/salt-cooling-curves/OCR/petrash-1959",
    "b12-petrash-cooling-rates": "quenching/salt-cooling-curves/OCR-cooling-rates/petrash-1959",
    "b1-kutateladze-1979": "thermal-exchange/boiling/OCR/kutateladze-1979",
    "b2-mikheev": "thermal-exchange/boiling/OCR/mikheev-1977",
    "b3-kutateladze-borishanskiy": "thermal-exchange/heat-transfer-handbooks/OCR/kutateladze-borishanskiy-1958",
    "b4-kondratiev": "thermal-exchange/regular-regime/OCR/kondratiev-1954",
    "b5-bubble-dynamics": "quenching/kobasko-heat-transfer/OCR/bubble-dynamics",
    "b6-kobasko-ht-fundamentals": "quenching/kobasko-heat-transfer/OCR/kobasko-ht-fundamentals",
    "b7-iq2-salt-solutions": "quenching/intensive-quenching/OCR/iq2-salt-solutions",
    "b8-basics-powder": "quenching/kobasko-heat-transfer/OCR/basics-powder",
    "b8-contemporary-methods": "quenching/kobasko-heat-transfer/OCR/contemporary-methods",
    "b9-polymeric-layer": "quenching/kobasko-heat-transfer/OCR/polymeric-layer",
    "b10-french-hamill": "quenching/salt-cooling-curves/OCR/french-hamill-1929",
    "b11-grabov-brines": "quenching/salt-cooling-curves/OCR/grabov-brines",
    "b13-kobasko-cacl2-scans": "quenching/salt-cooling-curves/OCR/kobasko-cacl2-scans",
    "b14-guseynov": "quenching/intensive-quenching/OCR/guseynov-2006",
    "b15-intensive-quenching-processes": "quenching/intensive-quenching/OCR/intensive-quenching-processes",
    "b16-liscic": "quenching/intensive-quenching/OCR/liscic-iq-technology",
    "b16-aronov-application": "quenching/intensive-quenching/OCR/aronov-application",
    "b16-worldwide-iq": "quenching/intensive-quenching/OCR/worldwide-iq",
    "b17-nanofluids": "quenching/oils-and-process/OCR/nanofluids",
    "b17-korad-low-carbon": "quenching/oils-and-process/OCR/korad-low-carbon",
    "b20-brito-vegetable-oils": "quenching/oils-and-process/OCR/brito-2019",
    "b18-zakharchenko": "quenching/oils-and-process/OCR/zakharchenko-2014",
    "b18-oil-contamination": "quenching/oils-and-process/OCR/oil-contamination",
    "b18-segerberg": "quenching/oils-and-process/OCR/segerberg-2001",
    "a6-ua20154": "quenching/salt-cooling-curves/OCR/ua20154",
    "a6-ua20904": "quenching/salt-cooling-curves/OCR/ua20904",
    "a6-ua432": "quenching/salt-cooling-curves/OCR/ua432",
    "a6-ua3591": "quenching/salt-cooling-curves/OCR/ua3591",
    "u8-nan02-wrong-content": "quenching/rejected/OCR/nan02-wrong-content",
    "wang-anderko-2012": "solutions/transport-models/OCR/wang-anderko-2012",
    "magomedov-1998": "solutions/transport-models/OCR/magomedov-1998",
    "mohamad-jawad-2022": "solutions/transport-models/OCR/mohamad-jawad-2022",
    "matubayasi-2013": "solutions/transport-models/OCR/matubayasi-2013",
    "u2-laliberte-density": "solutions/transport-models/OCR/laliberte-cooper-2004",
    "zemaitis-1986": "solutions/electrolyte-thermodynamics/OCR/zemaitis-1986",
    "aseyev-equilibria": "solutions/aseyev/OCR/aseyev-equilibria",
    "aseyev-methods": "solutions/aseyev/OCR/aseyev-methods",
    "aseyev-properties": "solutions/aseyev/OCR/aseyev-properties",
    "carbajo-1985": "thermal-exchange/boiling/OCR/carbajo-1985",
    "dhir-1979": "thermal-exchange/boiling/OCR/dhir-1979",
    "sakurai-shiotsu-hata-1990": "thermal-exchange/boiling/OCR/sakurai-shiotsu-hata-1990",
    "yao-henry-1978": "thermal-exchange/boiling/OCR/yao-henry-1978",
    "olek-zvirin-elias-1991": "thermal-exchange/boiling/OCR/olek-zvirin-elias-1991",
    "boyd-1991": "thermal-exchange/boiling/OCR/boyd-1991",
    "pronko-bulanova-1978": "thermal-exchange/boiling/OCR/pronko-bulanova-1978",
    "plummer-iloeje-griffith-1973": "thermal-exchange/boiling/OCR/plummer-iloeje-griffith-1973",
    "simencio-otero-viscaino-xu-2018": "thermal-exchange/boiling/OCR/simencio-otero-viscaino-xu-2018",
    "simencio-canale-2016": "thermal-exchange/boiling/OCR/simencio-canale-2016",
    "kobasko-de-souza-canale-2010": "thermal-exchange/boiling/OCR/kobasko-de-souza-canale-2010",
    "kanamori-ju-2020": "thermal-exchange/boiling/OCR/kanamori-ju-2020",
    "ma-varde-takahashi-2003": "thermal-exchange/boiling/OCR/ma-varde-takahashi-2003",
    "lozano-2015": "quenching/salt-cooling-curves/OCR/lozano-2015",
    "kobasko-aronov-powell-2010": "thermal-exchange/boiling/OCR/kobasko-aronov-powell-2010",
    "bui-dhir-1985": "thermal-exchange/boiling/OCR/bui-dhir-1985",
    "hesse-1973": "thermal-exchange/boiling/OCR/hesse-1973",
    "ramilison-lienhard-1987": "thermal-exchange/boiling/OCR/ramilison-lienhard-1987",
    "kalinin-berlin-kostiouk-1987": "thermal-exchange/boiling/OCR/kalinin-berlin-kostiouk-1987",
    "jordan-1969": "thermal-exchange/boiling/OCR/jordan-1969",
    "peterson-bajorek-2002": "thermal-exchange/boiling/OCR/peterson-bajorek-2002",
    "iloeje-plummer-rohsenow-1975": "thermal-exchange/boiling/OCR/iloeje-plummer-rohsenow-1975",
    "ahmad-meyer-hartwig-mudawar-2024": "thermal-exchange/boiling/OCR/ahmad-meyer-hartwig-mudawar-2024",
}


def ocr_job_dir(job_id: str, root: Path | None = None) -> Path:
    """Authoritative OCR dump for one catalogued source."""
    rel = OCR_JOB_REL.get(job_id)
    if rel is None:
        raise KeyError(f"no OCR layout for job {job_id}")
    return sources_root(root) / rel


def ocr_write_target(job_id: str, root: Path | None = None) -> tuple[Path, str]:
    """Group folder and dump dirname so page-ocr writes ``group/OCR/<source-id>/``."""
    dump = ocr_job_dir(job_id, root)
    return dump.parent.parent, f"{dump.parent.name}/{dump.name}"


def report_dir(root: Path | None = None) -> Path:
    """Non-OCR heat-treatment reports (page maps, formula indexes)."""
    root = root or repo_root()
    if (root / "reports").is_dir() and not (root / "tmp" / "reports" / "python").is_dir():
        return root / "reports" / "heat-treatment"
    return root / "tmp" / "reports" / "python" / "heat-treatment"
