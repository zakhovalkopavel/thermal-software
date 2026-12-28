# Zemaitis handbook — formula and data page map

Orientation step for Zemaitis, Clark, Rafal and Scrivner, *Handbook of
Aqueous Electrolyte Thermodynamics* (AIChE/DIPPR, Wiley, 1986), pick-list
A10. The map says which PDF pages hold numbered formulas and which pages hold
the tables those formulas use.

This page map is orientation. Coefficient rows are the Surya parse
`make heat-treatment-zemaitis-datasets` (`RefKey.Zemaitis1986`).

## Commands

Page map (pdftotext, no coefficients):

```bash
make heat-treatment-zemaitis-pages
```

Surya of every page in `ocrPages`. Needs `MODAL_TOKEN_ID` and
`MODAL_TOKEN_SECRET` in `.env`, and a one-time `make page-ocr-deploy-surya`.
Existing `page-NNNN.txt` files are skipped unless `FORCE=1`. `PAGE` is a
subset of the map (a smoke of the Pitzer table is page 204).

```bash
make heat-treatment-zemaitis-ocr
make heat-treatment-zemaitis-ocr PAGE=204
```

`page-map.json` and `page-map.md` are the orientation report.
Surya dumps are `OCR/zemaitis-1986/page-NNNN.txt` in `tmp/sources/solutions/electrolyte-thermodynamics/`.

Formula list and parameter datasets, after that OCR exists:

```bash
make heat-treatment-zemaitis-datasets
```

`formulas.md` lists every Surya math block, numbered equations first.
Parameter rows go to `shared/processed/solution/zemaitis1986/<compound>.json`,
one file per compound, `source` `Zemaitis1986`. Properties are `pitzerBeta`,
`pitzerBetaDerivative`, `bromleyB`, `bromleyIon`, `meissnerQ`, and `chenTau`.
`make solution-data-build` merges those rows into
`shared/processed/solution-data/models/…` and links compound-data
(`solutionData`). Runtime loads only through that path
(`SolutionDataStore`) — not the `solution/zemaitis1986/` tree. Scaled Pitzer
columns are stored as printed. A Bromley row whose OCR line has no column
heading does not get an ionic-strength limit. Meissner `q` keeps the printed
maximum-I letter. Guggenheim's multi-column β table, Criss–Cobble, and
Appendix B are not in those files.

The single-salt calculations are
[`docs/algorithms/zemaitis/README.md`](../../algorithms/zemaitis/README.md).
`SolutionPropertyService` returns γ± and uses Zemaitis a_w/boiling when Conde
is absent.

## What is paired

The walk keeps the current method (`PITZER'S METHOD`, `BROMLEY'S METHOD`,
`MEISSNER'S METHOD`, `CHEN'S METHOD`, `DENSITY`, `ENTHALPY`, and the
equilibrium headings). An appendix title switches to the method that appendix
feeds (4.4 and 4.5 → Pitzer, 4.2 → Bromley, 4.3 → Meissner, 4.6 → Chen,
3.1 → Criss–Cobble, B → equilibrium constants).

A page is a formula page when a line ends with an equation number and that
line defines the equation (`=` on the line, or the number alone under a line
with `=`). The spaced form `( 4 .5 1 )` counts. A symbol list that only
mentions `(2.21)` does not. A page is a data page when it carries an
appendix title, a `Table` caption with several decimals, or a dense numeric
continuation of an open appendix. Each appendix is paired with earlier
equations from the same chapter and, when the heading was found, the same
method. Contents, the index and reference lists are left out of the pairs.

Each pair records formula PDF pages, equation numbers, data PDF pages,
printed page numbers and table captions. `ocrPages` is the union of those
formula and data pages: the Surya job for the later parse.

## Code

| Piece | Path |
|---|---|
| Record | `python/src/heat_treatment_ocr/zemaitis_page_record.py` |
| Survey | `python/src/heat_treatment_ocr/zemaitis_page_survey.py` |
| Page-map CLI | `python/src/scripts/zemaitis_page_map.py` |
| Surya run | `python/src/heat_treatment_ocr/zemaitis_page_ocr.py` |
| Surya CLI | `python/src/scripts/zemaitis_page_ocr.py` |
| Formula list | `python/src/heat_treatment_ocr/zemaitis_formula_list.py` |
| Parameter parse | `python/src/heat_treatment_data/zemaitis_parameter_tables.py` |
| Dataset CLI | `python/src/scripts/zemaitis_datasets.py` |
| Tests | `python/tests/heat_treatment_ocr/test_zemaitis_page_survey.py`, `test_zemaitis_page_ocr.py`, `python/tests/heat_treatment_data/test_zemaitis_parameters.py` |

`make heat-treatment-test` runs the tests. The handbook PDF stays in the
local source pool and is mounted only for the page-map command.
