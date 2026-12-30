# Plan: boiling, heat flux, cooling curves and temperature fields from the quenching sources

Status: 🔵 planned · page survey done, no OCR run yet, no code written. A new session starts here.

Related: [`QUENCH_ENGINE.md`](QUENCH_ENGINE.md), [`QUENCH_SOURCE_PICKLIST.md`](QUENCH_SOURCE_PICKLIST.md),
[`HEAT_TREATMENT_DATA.md`](HEAT_TREATMENT_DATA.md), [`BODY_HEATING.md`](BODY_HEATING.md),
[`HTC_TRANSITION_BOILING_PLAN.md`](HTC_TRANSITION_BOILING_PLAN.md),
[`HTC_LEIDENFROST_DATA_PLAN.md`](HTC_LEIDENFROST_DATA_PLAN.md),
[`HTC_HEAT_FLUX_FIGURE_DIGITIZATION.md`](HTC_HEAT_FLUX_FIGURE_DIGITIZATION.md).
Rules: [`../scripts/OCR_POLICY.md`](../scripts/OCR_POLICY.md),
[`../SOURCE_POOL_ORGANIZATION.md`](../SOURCE_POOL_ORGANIZATION.md),
[`../DATASET_ORGANIZATION.md`](../DATASET_ORGANIZATION.md),
[`../scripts/HTC_FIGURE_READS.md`](../scripts/HTC_FIGURE_READS.md).

## 1. Goal

Take four kinds of information from the new sources:

| Topic | What is wanted | Who uses it |
|---|---|---|
| T1 | Boiling during quenching: film, transition, nucleate; when film collapses; wetting front | regime hint, Leidenfrost gate, transition-boiling plan |
| T2 | Heat flux, critical heat flux and HTC, by medium and by surface | HTC section, `quenchant-model-parameter` |
| T3 | Diagrams: \(q(T_w)\), \(\alpha(T_w)\), cooling curves, cooling-rate curves | figure datasets, `quench-cooling-curve` |
| T4 | Temperature distribution inside the body during quenching | quench engine and body-heating checks |

The weakest point today is the first maximum of the boiling curve, \(q_1\), and above all its
superheat \(\Delta T_1\), on real steel surfaces. Figures that show it come first (§5).

Not in this plan: changes to the calculator, the Leidenfrost gate or the transition model.
The results may support such changes; they need a separate decision.

## 2. Sources

| Working id | Source | Language, engine | File pages | Printed page → file page |
|---|---|---|---|---|
| `liscic-tensi-canale-totten-2010` | Liščić, Tensi, Canale, Totten (eds.), *Quenching Theory and Technology*, 2nd ed., 2010 | English, Surya | 728 | +17 |
| `totten-2007` | Totten (ed.), *Steel Heat Treatment: Metallurgy and Technologies*, 2007 | English, Surya | 850 | +13 |
| `liscic-tensi-luty-1992` | Liščić, Tensi, Luty (eds.), *Theory and Technology of Quenching: A Handbook*, 1992 | English, Surya | 499 | +15 |
| `eckstein-1981` | Eckstein (ed.), *Технология термической обработки стали*, 1976, Russian translation 1981 | Russian, Chandra | 609 | same number |
| `price-fletcher-1980` | Price, Fletcher, surface HTC during quenching of steel plates, *Metals Technology* 7 (1980) 203–211 | English, Surya | 9 | −202 |
| `hernandez-morales-1992` | Hernandez-Morales, Brimacombe, Hawbolt, inverse techniques for HTC in heat treating, *J. Mater. Eng. Perform.* 1 (1992) 763–772 | English, Surya | 9 | −762 |
| `kanamori-ju-2020` | Kanamori, Ju, HTC and distortion on a disk probe, 2020 | English | 9 | already read, all 9 pages |

- **All page numbers below are file pages.**
- The two papers are in the `thermal-exchange/heat-transfer/` group; the English handbooks are in `quenching/`.
- Every book has a text layer, so Tesseract is needed only where that layer fails. The text layer is for
  finding pages. It is not a data source: the 1992 scan has letter errors, the 2010 text has split words,
  and tables in the Russian text are broken.
- The 2010 book is the main source. The 1992 book is its first edition and many chapters repeat.
- The Kanamori–Ju file in the quenching folder is byte-identical to the one in the boiling folder.

## 3. What the survey already found

"Seen" means the page image was opened. Everything else comes from captions in the text layer and must be
confirmed in step 1.

| File page | Item | Topic | State |
|---|---|---|---|
| 2010 p. 383 | Fig. 12.4: \(\alpha(T_w)\) for unoxidized and oxidized steel in 20 °C water, individual markers, three series (after Lambert & Economopoulos 1970; Price & Fletcher 1980) | T2, T3 | seen |
| 2010 p. 371 | Fig. 11.35: steel probe in still 20 °C water: surface and 1.5 mm temperatures, \(q(t)\), \(q(T_w)\); text prints \(q_{max}=4.3\) MW/m² at 2.5 s | T2, T3 | seen |
| 2010 p. 370 | Fig. 11.34: the same for still 20 °C mineral oil; text prints \(q_{max}=2.3\) MW/m² at 7.5 s | T2, T3 | seen |
| 2010 p. 369 | Fig. 11.33: \(q(t)\) for oil and three polymer concentrations | T3 | seen |
| 2010 p. 366 | Fig. 11.30: \(\alpha(t)\) and \(\alpha(T_w)\), 50 mm probe in oil | T2, T3 | seen |
| 2010 p. 255 | Figs. 9.5, 9.6: \(T(r/R)\) at several times for 30, 50, 100 mm cylinders of 34Cr4 steel, \(h=1500\) W/(m²·K); surface–core difference | T4 | seen |
| 2010 pp. 185–194 | Figs. 6.6–6.16: heat flux, Leidenfrost and DNB temperatures, immersion and spray, several metals | T1–T3 | caption |
| 2010 pp. 307–328 | Ch. 10: film stability, silver and nickel probes, oxide layer (p. 323) | T1, T3 | caption |
| 2010 pp. 545, 565 | Figs. 15.9, 15.25: first critical heat flux against salt concentration and oil temperature | T2 | caption |
| 2010 p. 566 | Table 15.12: mean HTC in mineral oils | T2 | caption |
| 2010 p. 381 | Table 12.3 area: HTC by medium (1992 Table 9.3, p. 267) | T2 | text |
| 2007 p. 296 | Table 6.2: mean HTC by medium; Fig. 6.3: \(\alpha(T_w)\), stainless cylinder in oil | T2, T3 | seen |
| 2007 p. 576 | Fig. 9.21: \(\alpha(T_w)\), austenitic steel cylinder in 30 °C water and in 60 °C oil | T2, T3 | seen |
| 2007 p. 578 | Figs. 9.24, 9.25: temperature and heat-flux fields with a moving wetting front | T1, T4 | seen |
| 2007 p. 585 | Figs. 9.31, 9.32: surface oxidation against wetting times | T1 | caption |
| 2007 pp. 605, 610 | Figs. 9.54, 9.59: \(T(t)\) and \(q(T_w)\), 8 and 9 mm silver cylinders | T3 | caption |
| Eckstein p. 21 | Mean HTC by medium: furnace 15 … oil 580, lead 1200, water 3500 W/(m²·K) | T2 | text |
| Eckstein pp. 40–42 | Figs. 1.16–1.18: how \(\lambda/\alpha\), shape and size set the temperature field | T4 | seen |
| Eckstein pp. 46–50 | Worked shaft example: eqs. (1.36), (1.37), Figs. 1.21–1.27, heating, oil and water cooling | T4 | seen |
| Eckstein p. 210 | Table 4.2: HTC of gas, fluidized bed, nitrate salts, lead, Pb–Bi, "сода" | T2 | seen |
| Eckstein p. 547 | Tables 6.6, 6.7: melting points and working ranges of salt baths | T2 | seen |
| Eckstein pp. 548–551 | Figs. 6.64–6.68: probe, cooling-rate curves in water, oil and PVA solutions, maximum \(\alpha\) against probe conductivity | T2, T3 | seen |

### The two papers (all pages read in the text layer, figures seen)

**Price & Fletcher 1980** — the best surface data found so far. Quench from 850 °C, bath 20 °C.

| Page | Item | Topic |
|---|---|---|
| 1–2 | Set-up: AISI 304 plates 120 × 120 mm, 3.3 and 15 mm thick, ground on 400 grade paper; thermocouples at the centre and 1.8 mm deep; still water, stirred polymer and oil; Table 1 properties | all |
| 3–4 | Algorithm: explicit finite differences, eqs. (1)–(4), flow diagram Fig. 3 | method |
| 3 | Fig. 4: \(c_p\), \(a\), \(\lambda\) of steel 830A31 against temperature | T4 |
| 4–5 | Figs. 5–8: cooling curves in water (clean and oxidized), polymer, oil | T3 |
| 6 | Figs. 9, 10: \(h(T_w)\) in water: thin strip, five clean plates, their mean, oxidized plate. **Fig. 10a–c: draft reads `priceFletcher1980-fig10a`…`fig10c` wait for confirmation** | T2, T3 |
| 7 | Figs. 11, 12: \(h(T_w)\) in 25 % polymer and in oil, clean and slightly oxidized | T2, T3 |
| 7 | Fig. 13: **measured** and calculated temperatures through a 40 mm En 30B plate, water and oil | T4 |
| 8 | Printed conclusions: vapour blanket 1400 ± 600; mean maximum in water 13 500 (clean 12 200–18 500, oxidized 10 600–20 060); polymer 7000; oil 2000 W/(m²·K) | T1, T2 |

**Hernandez-Morales, Brimacombe & Hawbolt 1992** — the inverse method, with data to test it.

| Page | Item | Topic |
|---|---|---|
| 2–4 | Algorithm: sequential function specification (Beck), eqs. (1)–(7), flowchart Fig. 3 | method |
| 3–4 | AISI 304 disk 200 × 20 mm in still 60 °C water, thermocouple 1.4 mm deep: \(T(t)\) Fig. 4, \(q(T_w)\) Fig. 5, \(h(T_w)\) Fig. 6; properties Table 1 | T2, T3 |
| 5–7 | Two test cases with exact solutions: cylinder with constant flux (Table 2) and constant \(h\) (Table 3) | method check |
| 7–8 | Air-cooled steel rods 8 and 15 mm: \(T(t)\), \(h(T_w)\), Tables 4–6; effect of the number of future steps, Fig. 15 | T3 |

### Points to watch

- **Handbook Fig. 12.4 does not match the paper.** Its legend assigns the filled markers (clean steel, maximum
  about 10⁴ near 200 °C) to Price & Fletcher. The paper's mean curve for clean plates (Fig. 10b) peaks near
  13 500 at about 380 °C. Use the paper for this experiment. The other two series wait for Lambert's original.
- **Thin oxide helps the vapour blanket** here, while Price & Fletcher cite Moreaux for the opposite effect with much
  thicker layers. Store the oxide description with each curve; never reduce it to "oxidized: yes or no".
- **The peak of \(h\) is not the peak of \(q\).** Calculate \(q=h\,(T_w-T_{ref})\) over the whole curve, then find
  \(q_1\) and \(\Delta T_1\).
- **Scatter is part of the result.** Five clean plates gave maxima from 280 to 510 °C. Store all five curves, not only the mean.

- **One number, two books.** Table 6.2 of the 2007 book cites Eckstein and prints the same values as
  Eckstein p. 21. Count it as one source, not as confirmation.
- **Mean HTC is not a boiling curve.** "Water 3500, oil 580" is one average for a whole quench. Never use
  it as a point of \(q(T_w)\).
- **Reference temperature of \(\alpha\).** Before turning \(\alpha(T_w)\) into \(q\), find whether the author
  used \(T_w-T_{bath}\) or \(T_w-T_{sat}\). If it is not stated, store \(\alpha\) only.
  Price & Fletcher eq. (3) uses the bath temperature, so there \(q=h\,(T_w-20\,°C)\).
- **Fig. 12.4 is second-hand.** It redraws two original papers. Record the originals as wanted sources (§9).
- **Fig. 6.66 caption** (Eckstein p. 550) swaps the symbols \(\alpha\) and \(\lambda\) against its axes. The axes
  use W/(cm²·K) and W/(cm·K), and the scale is logarithmic with uneven printed numbers.
- **"Сода" in Table 4.2** (Eckstein p. 210) has a range of 120–820 °C and 36 000 W/(m²·K) at 3 m/s. Soda melts at
  about 850 °C, so this is probably liquid sodium, mistranslated. Do not store it as soda; confirm with another source.
- **Fig. 15.9** (2010 p. 545) plots \(q_{cr1}\) for NaCl and LiCl solutions, like the curve already stored from
  pick-list item B7. Compare them before reading it again.
- **Silver and nickel probes are not steel.** Store the probe metal, size and surface with every curve.

## 4. Pages to OCR

Priority 1 is enough for all four topics. Priority 2 is wider background, run only when wanted.

| Id | Priority 1 | Pages | Priority 2 | Pages |
|---|---|---|---|---|
| `liscic-tensi-canale-totten-2010` | 146–171, 176–221, 240–243, 253–257, 306–331, 350–374, 381–392, 431–436, 534–549, 565–577 | 179 | 225–227, 237–239, 264–266, 269–270, 276, 279, 281–283, 334–337, 340–344, 394–402, 406–409, 418–419, 439–444, 449–456, 463–476, 484–495, 552, 556–558, 583, 586, 589–591, 595–596, 599, 603–607, 615–617, 628–633, 657–658, 664, 700–709 | 119 |
| `totten-2007` | 291–297, 393–396, 563–610 | 59 | 327–330, 332, 388, 614–615, 637–638, 642 | 11 |
| `liscic-tensi-luty-1992` | 105, 244, 246, 249–257, 266–267, 325–328, 341–344 | 22 | — | 0 |
| `price-fletcher-1980`, `hernandez-morales-1992` | 1–9 each | 18 | — | 0 |
| **English, Surya** | | **278** | | **130** |
| `eckstein-1981` | 21, 39–50, 209–210, 547–551 | 20 | 11–20, 22–38 | 27 |
| **Russian, Chandra** | | **20** | | **27** |

**Decided by the user (29 December 2026): Surya runs locally.** Chandra runs on Modal.

Machine time, from the mean of pages already read in this project:

| Engine | Pages measured | Seconds per page | Priority 1 | Priority 2 |
|---|---|---|---|---|
| Surya local (CPU), chosen | 782 | 164 | about 13 h | about 6 h |
| Surya on Modal (T4), for comparison | 4278 | 15 | about 1.2 h | about 0.6 h |
| Chandra on Modal (A10G) | 645 | 60 | about 20 min | about 27 min |

## 5. Order of value

1. **The two papers:** both are complete, short and give the algorithm with its data. Put them first in the batch.
2. **Steel in water and oil with \(q(T_w)\) or \(\alpha(T_w)\):** 2010 pp. 366, 370, 371, 383; 2007 pp. 296, 576.
3. **Temperature fields with full input data:** Price & Fletcher Fig. 13 (measured);
   Eckstein pp. 46–50; then 2010 p. 255.
4. **Critical flux, Leidenfrost and DNB temperature by metal and medium:** 2010 ch. 6 and ch. 15.
5. **Surface condition:** 2010 pp. 215, 240–243, 311, 323; 2007 p. 585.
6. **Printed HTC tables by medium, salt baths.**
7. **Cooling and cooling-rate curves:** Eckstein pp. 549–551, 2010 ch. 10 and ch. 12.

## 6. Work steps

### Step 1 — Finish page detection

- Rebuild the topic map with `tmp/reports/quench-handbooks-2026/page_map.py` if needed. That folder already
  holds the text layers and `page-map.json`; it is a local working folder and is not tracked.
- Open every page marked "caption" or "text" in §3. Correct the lists in §4.
- Compare chapters of the 1992 and 2010 books. Keep a 1992 page only when it has something the 2010 page
  lacks or prints a figure more clearly.
- Use Tesseract (`rus`, inside the Python container) only for a page whose text layer is empty or unreadable.

**Done when** each figure and table in §3 is marked seen, kept or dropped, with a reason for dropping.

### Step 2 — Register the sources

- Correct the file names: "Liscić" → "Liščić", "Toten" → "Totten", and the stray spaces in
  "heat- transfer" and "heat- treating" (Hernandez-Morales 1992).
- Read the title pages. Add six entries to `shared/references/references.json` (the last used index is 206),
  then `make references-generate` and `make references-check`. Proposed keys: `LiscicTensiCanaleTotten2010`,
  `Totten2007`, `LiscicTensiLuty1992`, `Eckstein1981`, `PriceFletcher1980`, `HernandezMoralesBrimacombeHawbolt1992`.
- Chapters have their own authors. Name the chapter author in the dataset note, for example Luty, Kobasko.
- Add the files to the local source register. Add rows to `QUENCH_SOURCE_PICKLIST.md` (next id B22).

### Step 3 — Batch OCR script

Extend the existing runner; do not write a second one.

| File | Change |
|---|---|
| `python/src/heat_treatment_ocr/quench_handbook_ocr_jobs.py` | new catalog, same form as `boiling_ocr_jobs.py`; page lists from §4; `QUENCH_HANDBOOK_EN_ORDER`, `QUENCH_HANDBOOK_RU_ORDER` |
| `python/src/heat_treatment_ocr/ocr_jobs.py` | include the new jobs in `OCR_JOBS` |
| `python/src/heat_treatment_ocr/paths.py` | dump folders in `OCR_JOB_REL`: `quenching/OCR/<id>`, `metals/OCR/eckstein-1981`, `thermal-exchange/heat-transfer/OCR/<id>` for the two papers |
| `python/src/scripts/heat_treatment_ocr_run.py` | batches `quench-handbooks-en`, `quench-handbooks-ru` |
| `scripts/make.d/19-heat-treatment-ocr.mk` | targets below |
| `python/tests/heat_treatment_ocr/test_quench_handbook_ocr_jobs.py` | page counts, no duplicates, pages inside the book, every job has a dump folder |

```bash
make quench-handbooks-ocr-list      # pages read and pages left, both languages
make quench-handbooks-ocr-en        # Surya, always local (CPU), like boiling-ocr
make quench-handbooks-ocr-ru        # Chandra, Modal
```

- **The engine must be tied to the batch.** `OcrJob` has no engine field, and a finished page is skipped
  whichever engine wrote it. A Russian page read by Surya by mistake would stay. Fix the engine in each
  target, and make the runner stop when `PAGE_OCR_ENGINE` does not match the batch.
- Priority 2 pages are separate jobs with the suffix `-p2` and the same dump folder. First check that a second
  job does not overwrite the summary file of the first; if it does, use one job with a longer page list.
- `page-ocr` reads DjVu directly; no conversion is needed.
- `OcrBatch` prints its first time estimate from local Surya speed. Pass the speed of the chosen engine.
- The English target sets `BACKEND := local` and `ENGINE := surya` itself, whatever `.env` says.
- The Russian target needs `MODAL_TOKEN_ID` and `MODAL_TOKEN_SECRET` in `.env`. If the Chandra application is not
  deployed: `make page-ocr-deploy-chandra`.

### Step 4 — Run and check

1. Trial: one page per engine, 2010 p. 381 and Eckstein p. 210. Compare every table cell with the page image.
2. Run both priority 1 batches. The local English one takes about 13 h; it can be stopped with Ctrl+C and
   started again, and continues with the missing pages.
3. Check that no page is missing and that no dump is empty.
4. Check every equation and table that will be used against the page image. Ignore "tables" that OCR
   makes out of diagrams.

### Step 5 — Extract

| What | How | Where |
|---|---|---|
| T1 text and equations | short notes: statement, conditions, chapter author, page | `docs/algorithms/`, by topic; no long quotations |
| T2 printed tables | table adapter, checked on the image | `shared/processed/heat-treatment/`, `quenchant-model-parameter` |
| T2, T3 \(q(T_w)\), \(\alpha(T_w)\) | figure route: calibrate, read, user confirms on the Figures screen | `shared/processed/heat-transfer/<id>/figure-reads.json` |
| T3 cooling and cooling-rate curves | same figure route | `quench-cooling-curve` |
| T4 worked example | printed inputs and equations | author checkpoint test ([`../AUTHOR_CHECKPOINT_TESTS.md`](../AUTHOR_CHECKPOINT_TESTS.md)) |
| T4 \(T(r/R)\) curves | figure route, one series per time | figure reads; check first whether the format can hold a time per series |

- Add the figures to [`HTC_HEAT_FLUX_FIGURE_CHECKLIST.md`](HTC_HEAT_FLUX_FIGURE_CHECKLIST.md) before reading them.
- Store the full page image, not a crop. Page images stay out of git
  ([`../scripts/PROCESSED_IMAGES.md`](../scripts/PROCESSED_IMAGES.md)).
- Every value keeps `ref`, `page` and its kind: printed or read from a figure.
- With every curve store: metal or steel grade, size, surface, medium, bath temperature, agitation, start
  temperature, and whether \(q\) was measured or calculated from temperatures. Write "not stated" if so.

### Step 6 — Use the results for checks

- **Shaft example (T4).** Inputs printed by Eckstein: steel 34CrMo4, diameter 100 mm, length 360 mm,
  start 840 °C, \(\lambda=35\) W/(m·K), \(a=8.3\cdot10^{-6}\) m²/s, \(\alpha=580\) (oil) and 3500 (water) W/(m²·K).
  Take the bath temperature from the text. Calculate the field and compare it with Figs. 1.24–1.27.
- **Second field check (T4).** 2010 p. 255: 30, 50 and 100 mm cylinders at one constant \(h=1500\) W/(m²·K).
  The 2007 copy calls these curves calculated, so this compares two calculations, not calculation with measurement.
- **Surface table.** One table of \(\Delta T_1, q_1, \Delta T_2, q_2\) by metal, surface, medium and subcooling,
  joining these reads with the confirmed ones (Bui–Dhir, Peterson–Bajorek, Kalinin, Zakharchenko).
  Leave a cell empty when the curve does not show the point.
- **Measured field check (T4).** Price & Fletcher Fig. 13 is the only measured temperature distribution found. The curves
  carry no times, so look for them in the text; if absent, match each curve by its centre temperature.
  The plate is nickel-plated, and the \(h\) used comes from the stainless plates.
- **Inverse method (extraction only).** Write both algorithms down in `docs/algorithms/`: Price & Fletcher (trial and
  error over a time interval) and Beck's sequential method. They are the input for step D3 of
  [`HEAT_TREATMENT_DATA.md`](HEAT_TREATMENT_DATA.md) §4.1; coding that step is a separate decision.
  Test data are ready: exact cases of 1992 Tables 2 and 3, then the disk (Fig. 4 in, Figs. 5 and 6 out), then the
  Price & Fletcher plates. Printed limits: 0.2 mm error in a 1.8 mm depth already gives an unacceptable error in \(h\);
  Lambert's error for a 20 mm cylinder is up to 10 % at 2 mm depth and below 1 % at 1 mm.
- **Probe check.** The 2010 pp. 370–371 probe gives temperatures at two depths and the resulting \(q\).
  See whether \(q\) can be recalculated from the two temperatures. This tests the idea of getting heat flux
  from ordinary quench curves.

## 7. Repeated figures

Read each figure once, from the clearest print, and list the other places in its note.

| Subject | Seen in | Read from |
|---|---|---|
| \(T(r/R)\) for 30, 50, 100 mm cylinders | 2010 p. 255; 2007 p. 606; 1992 p. 140 | 2010 |
| Measured and calculated curves, 50 mm probe | 2010 p. 366; 2007 pp. 395–396 | 2010 |
| Silver cylinder \(T(t)\), \(q(T_w)\) | 2010 p. 354; 2007 p. 605; 1992 p. 244 | 2010 |
| Spray HTC against \(T_w\) | 2010 p. 192; 2007 p. 590; 1992 p. 104 | 2010 |
| Mean HTC by medium | Eckstein p. 21; 2007 p. 296 | Eckstein |

## 8. Acceptance

- [ ] Every item in §3 is seen, kept or dropped with a reason
- [ ] References registered; `make references-check` passes
- [ ] Both batches complete for priority 1; Russian dumps show engine `chandra`, English ones `surya`
- [ ] Batch tests pass in Docker (`make heat-treatment-test`)
- [ ] Used tables and equations checked on the page image
- [ ] Figures of §5, groups 1 to 3, confirmed by the user and stored
- [ ] Shaft example compared with the calculation, differences explained
- [ ] Surface table written, empty cells left empty
- [ ] Pick list, figure checklist, script docs and `IMPLEMENTATION_STATUS.md` updated in the same change

## 9. Open questions

| Question | Suggested answer |
|---|---|
| Run priority 2 now? | No; first see what priority 1 gives |
| Get Lambert N., Economopoulos M., "Measurement of the heat-transfer coefficients in metallurgical processes", *Journal of the Iron and Steel Institute* 208 (1970) 917–928? | Yes: the other two series of Fig. 12.4. Check the probe metal; nickel and mild steel were used. Price & Fletcher 1980, the second original, is now in the pool |
| Add Gupta S.M., *Measurement of quench heat transfer coefficients and their use in heat treatment design*, thesis, University of British Columbia, DOI 10.14288/1.0078660? | Yes: open access, 1977. It is the experiment behind the 1992 paper, which prints only one of its water quenches; the thesis also has air, oil and 3 % NaCl brine |
| Eckstein p. 210 gives lead 23 000 at 3 m/s, p. 21 gives 1200 W/(m²·K) | Keep both with their conditions; do not average |

## 10. Risks

| Risk | Answer |
|---|---|
| Small figures in the books limit reading accuracy | render at higher dpi; record the reading error; prefer originals |
| Curves in handbooks are smoothed or redrawn | mark as second-hand; do not fit coefficients to them alone |
| Calculated \(q\) presented as measured | record the author's method for every curve |
| One experiment counted several times | §7 and the original author in each note |
