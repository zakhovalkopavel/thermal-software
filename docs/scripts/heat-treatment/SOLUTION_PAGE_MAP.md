# Solution handbooks — formula and data page map

Orientation step for the Aseyev handbooks and Matubayasi,
*Surface Tension and Related Thermodynamic Quantities of Aqueous Electrolyte
Solutions*. The map says which PDF pages Surya reads. Tesseract drafts under
`tmp/reports/python/heat-treatment/tesseract-draft/` are not dataset text.

Methods (Begell House, 2001, `AseyevMethods2001`) is the coefficient copy.
Properties Section I and Equilibria Part I repeat those tables and are not
scanned. Interparticle is not scanned.

## Commands

Page map (Tesseract orientation, no coefficients):

```bash
make heat-treatment-solution-pages
```

Surya, one step at a time. Needs `MODAL_TOKEN_ID` and `MODAL_TOKEN_SECRET`
in `.env`, and a one-time `make page-ocr-deploy-surya`.

```bash
make heat-treatment-solution-ocr STEP=coefficients BACKEND=modal
make heat-treatment-solution-ocr STEP=surface-tension BACKEND=modal
make heat-treatment-solution-ocr STEP=thermal-conductivity BACKEND=modal
make heat-treatment-solution-ocr STEP=equilibria BACKEND=modal
```

`PAGE=67` checks one page and must already be on that step. `FORCE=1`
re-scans. Each book keeps one dump directory, so a later step does not
repeat a page that is already there:

`tmp/reports/python/heat-treatment/aseyev-methods/ocr/page-NNNN.txt`
`tmp/reports/python/heat-treatment/aseyev-properties/ocr/`
`tmp/reports/python/heat-treatment/aseyev-equilibria/ocr/`
`tmp/reports/python/heat-treatment/matubayasi-2013/ocr/`

Datasets, after that step's Surya pages exist. A missing page stops the
build. Calculated columns are not written as measurements. A printed formula
result is stored only when the same composition has two printed temperatures.

```bash
make heat-treatment-solution-datasets STEP=coefficients
make heat-treatment-solution-datasets STEP=surface-tension
make heat-treatment-solution-datasets STEP=thermal-conductivity
make heat-treatment-solution-datasets STEP=equilibria
```

The page lists and the skip reasons are regenerated in
`tmp/reports/python/heat-treatment/solution-ocr/page-map.md`.
