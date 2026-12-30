# HTC sources and meta files

Date: 2026-12-26. Companion to
[`HTC_CORRELATION_VERIFICATION_STATE.md`](HTC_CORRELATION_VERIFICATION_STATE.md).
The code-gap build plan is [`HTC_CODE_GAP_BUILD_PLAN.md`](HTC_CODE_GAP_BUILD_PLAN.md).

Working originals live under `tmp/sources/`. Literature `RefKey`s live in
`shared/references/references.json`. OCR `summary.json` `skipped: true` means
that run reused an existing page dump. Page text beside the summary is still
present. Chandra invented graph tables are not dataset numbers.

## 1. Catalog and index meta files

| File | Role |
|---|---|
| `shared/references/references.json` | Single literature source. 180 keys; last index 180 `RohsenowHartnettCho1998` |
| `backend/src/common/thermal/enum/ref-key.enum.ts` | Generated TypeScript `RefKey` |
| `backend/src/common/thermal/dto/ref-key.dto.ts` | Generated `REFERENCES_META` |
| `python/src/references/ref_key.py` | Generated Python `RefKey` |
| `python/src/references/references_meta.py` | Generated Python metadata |
| `docs/REFERENCES.md` | Generated human table |
| `shared/processed/heat-treatment/index.json` | Heat-treatment dataset index. `quench-htc-profile` entries are empty |
| `docs/algorithms/heat-transfer-coefficient/HTC_00_REGIMES_OVERVIEW.md` | Regime entry |
| `docs/algorithms/heat-transfer-coefficient/HTC_01_CRITICAL_FLUX.md` | CHF / MHF |
| `docs/algorithms/heat-transfer-coefficient/HTC_02_FILM_BOILING.md` | Film boiling |
| `docs/algorithms/heat-transfer-coefficient/HTC_03_NUCLEATE_BOILING.md` | Nucleate boiling |
| `docs/algorithms/heat-transfer-coefficient/HTC_03_ELECTROLYTE_POOL_BOILING.md` | Jamialahmadi and boiling papers |
| `docs/algorithms/heat-transfer-coefficient/HTC_04_FILM_CONDENSATION.md` | Condensation |
| `docs/algorithms/heat-transfer-coefficient/HTC_06_FLOW_BOILING_AND_FLUIDIZED.md` | Flow boiling and fluidized bed |
| `docs/algorithms/heat-transfer-coefficient/HTC_05_TRANSIENT_NUCLEATE_DURATION.md` | \(\tau_{nb}\) |
| `docs/algorithms/heat-transfer-coefficient/MIKHEEV_EPSILON_L.md` | Table 3-1 fit |
| `docs/migration/thermodynamics/CH07_APPENDIX_A_INTERNAL_FLOW.md` | Pipe / duct / coil |
| `docs/migration/thermodynamics/CH07_APPENDIX_A_ROHSENOW.md` | Rohsenow duct, liquid-metal, coil, roughness keys |
| `docs/migration/thermodynamics/CH07_APPENDIX_NATURAL_ROHSENOW.md` | Rohsenow external and enclosure keys |
| `docs/migration/thermodynamics/CH07_APPENDIX_B_PLATES.md` | Plates |
| `docs/migration/thermodynamics/CH07_APPENDIX_C_CYLINDERS.md` | Cylinders |
| `docs/migration/thermodynamics/CH07_APPENDIX_D_SPHERES.md` | Spheres |
| `docs/migration/thermodynamics/CH07_APPENDIX_E_SPECIAL.md` | Tube banks, packed beds, jets, rotating, mixed |
| `docs/migration/thermodynamics/CH07_DIMENSIONLESS_NUMBERS.md` | CH07 parent |
| `docs/migration/thermodynamics/CHECKLIST.md` | PHASE 6 tracker; boxes stale, see the verification file |
| `docs/plans/HTC_HEAT_FLUX_FIGURE_DIGITIZATION.md` | Figure-read plan |
| `docs/plans/HTC_HEAT_FLUX_FIGURE_CHECKLIST.md` | Figure working list |
| `docs/plans/HTC_CODE_GAP_BUILD_PLAN.md` | Code-gap build plan |
| `docs/plans/PAGE_SEGMENTATION_AND_GRAPHIC_DIGITIZATION.md` | Later universal digitizer; source-extractor still deferred |
| `docs/AUTHOR_CHECKPOINT_TESTS.md` | Checkpoint rule |
| `docs/DATASET_ORGANIZATION.md` | Dataset layout |
| `docs/scripts/OCR_POLICY.md` | Surya default; Chandra for Russian |

After editing `references.json`, run `make references-generate` and
`make references-check`. Never hand-edit the generated mirrors.

## 2. Dataset and test meta files

| File | Kind |
|---|---|
| `shared/processed/heat-transfer/nucleate-boiling-htc/checkpoints.json` | Printed calculated nucleate HTC |
| `shared/processed/heat-transfer/tolubinsky1980/figure-reads.json` | Tolubinsky Figs. 56, 57, 58, 59, 63, and 64 figure reads |
| `shared/processed/heat-transfer/buiDhir1985/figure-reads.json` | Figs. 3–5, transition boiling of water on copper |
| `shared/processed/heat-transfer/petersonBajorek2002/figure-reads.json` | Figs. 4–8, quenched cylinders and minimum film temperature |
| `shared/processed/heat-transfer/dhirPurohit1978/printed.json` | Tables 1 and 2, minimum film boiling of water on spheres |
| `shared/processed/heat-transfer/kalinin1987/figure-reads.json` | Fig. 47a–f, reprinted boiling curves |
| `shared/processed/heat-transfer/zakharchenko2014/figure-reads.json` | Figs. 1.3 and 2.18–2.20, oxidized steel and rail joint bars |
| `shared/processed/heat-transfer/<source-id>/pages/` | Page images (git-ignored) and axis configs of confirmed figures |
| `backend/test/unit/thermodynamics/data/nucleate-boiling-htc-checkpoint-register.data.ts` | Calculator comparison register |
| `backend/test/unit/thermodynamics/data/nucleate-boiling-htc-figure-read-register.data.ts` | Figure-read comparison register |
| `shared/processed/heat-treatment/quenchant-model-parameters/*.json` | Boiling / quench coefficients |

Quenchant-model-parameter files used by HTC work:

`critical_heat_flux_k.json`, `critical_heat_flux_water_atm.json`,
`nucleate_boiling_exponent.json`, `nucleate_boiling_water.json`,
`film_boiling_bromley.json`, `film_boiling_beta.json`,
`film_boiling_radiation.json`, `bubble_growth_beta.json`,
`q_cr1_concentration.json`, `omega_bi.json`, `htc_bath_temperature.json`,
`htc_real_to_effective_ratio.json`, `shape_factor.json`, `ms_carbon.json`.

## 3. Working reports under `tmp/reports/htc/`

These are working files, not datasets. Several 2026-12-23 files are stale;
the verification inventory names the stale claims.

| File | Use |
|---|---|
| `htc-formula-ocr-verification.md` | 2026-12-23 formula audit |
| `htc-formula-ocr-progress.md` | Progress of that audit |
| `htc-ch07-unverified-removed.md` | Removal list from that audit |
| `htc-still-unproven-correlations.md` | Unproven items and missing originals |
| `htc-new-sources-proposal.md` | VDI and new-paper recheck |
| `htc-new-sources-tesseract-orientation.md` | Pass-2 orientation |
| `htc-handbook-ocr.plan.md` | Handbook OCR plan |
| `htc-formula-ocr-hits.json` | OCR hit index |
| `htc-gunn-1978-ocr-check.md` | Gunn 1978 proof |
| `htc-mikheev-isachenko-formula-verification.md` | Mikheev / Isachenko proof |
| `htc-mikheev-isachenko-tesseract-orientation.md` | Russian orientation |
| `htc-isachenko-coils-annulus-epsilon-l-proposal.md` | Coil / annulus proposal |
| `htc-boiling-papers-detailed-report.md` | Boiling-paper survey |
| `htc-boiling-papers-apply-proposal.md` | Boiling-paper apply proposal |
| `vdi-2010-needed-pages.md` / `.json` | VDI page selection |
| `tolubinsky-stephan-implementation-verification.md` | Pre-fix saturation check |
| `tolubinsky-stephan-saturation-update.md` | Post-fix live API values |
| `nacl-10pct-nucleate-*.md` / `.json` | Solution nucleate comparison |
| `tolubinsky-fig58-59/` | Overlays and working digitizer output |
| `kutateladze-figures/` | Working digitizer; automatic lists rejected |

Python-container reports land in host `tmp/reports/python`, which is
`/app/reports` in that container.

## 4. OCR `summary.json` files used for HTC

`summary.ref` is the OCR job’s label. It is not always a catalog `RefKey`.

### 4.1 `tmp/sources/thermal-exchange/heat-transfer/OCR/`

| source-id | engine | pages in summary | Catalog `RefKey` | Notes |
|---|---|---|---|---|
| `incropera-2011` | surya | 199 | `Incropera2011` | Selected formula pages, not the whole book |
| `vdi-2010` | surya | 143 | `VDI2010` | Selected chapters |
| `whitaker-1972` | surya | 11 | `Whitaker1972` | |
| `churchill-bernstein-1977` | surya | 7 | `ChurchillBernstein1977` | |
| `churchill-1977-friction` | surya | 2 | `Churchill1977Friction` | |
| `petukhov-1970` | surya | 62 | `Petukhov1970` | |
| `dostal-gnielinski-2022` | surya | 12 | summary says `Gnielinski1976` | Label mismatch |
| `taler-2017` | surya | 7 | `Taler2017` | |
| `sobota-htc-hx` | surya | 18 | `Sobota2011` | |
| `gunn-1978` | surya | 10 | `Gunn1978` | |
| `gunn-ahmad-sabri-1987` | surya | 9 | `GunnAhmadSabri1987` | |
| `sandall-hanna-1979` | surya | 3 | `SandallHanna1979` | |
| `wasan-jones-vonbehren-1971` | surya | 9 | `WasanJonesVonBehren1971` | |
| `harriott-hamilton-1965` | surya | 6 | `HarriottHamilton1965` | |
| `hughmark-1971` | surya | 8 | `Hughmark1971` | |
| `musschenga-hamersma-fortuin-1992` | surya | 20 | `MusschengaHamersmaFortuin1992` | |
| `ibrahim-walker-1980` | surya | 9 | `IbrahimWalker1980` | |
| `hunziker-1958` | surya | 21 | `Hunziker1958` | |
| `yakhot-orszag-yakhot-1987` | surya | 8 | `YakhotOrszagYakhot1987` | |
| `ji-ribbed-2012` | surya | 10 | summary says `Gnielinski1976` | Label mismatch |
| `cooper-1984` | surya | 9 | `Cooper1984` | |
| `stephan-abdelsalam-1980` | surya | 15 | `StephanAbdelsalam1980` | |
| `hamilton-kedzierski-kaul-2005` | surya | 18 | `HamiltonKedzierskiKaul2005` | Pass-2 skipped later PDF pages |
| `agma-yildiz-2024` | surya | 4 | `AgmaYildiz2024` | Later pages not in this dump |
| `jamialahmadi-helalizadeh-muller-steinhagen-2004` | surya | 14 | `JamialahmadiHelalizadehMullerSteinhagen2004` | |
| `peyghambarzadeh-hatami-ebrahimi-2014` | surya | 11 | `PeyghambarzadehHatamiEbrahimi2014` | |
| `gu-lyu-liu-wang-wu-2020` | surya | 11 | `GuLyuLiuWangWu2020` | |
| `hoang-song-chu-euh-2017` | surya | 11 | `HoangSongChuEuh2017` | |
| `feng-li-guo-lei-zhao-2019` | surya | 12 | `FengLiGuoLeiZhao2019` | |
| `rini-chen-lou-2001` | surya | 20 | catalog `RiniChenChow2001` | PDF authors print Lou; catalog key prints Chow. Summary ref `RiniChenLou2001` is absent from the catalog |
| `mikheev-1977` | chandra | 45 | `Mikheev1977` | Selected handbook pages |
| `isachenko-osipova-1981` | chandra | 50 | `IsachenkoHeatTransfer` | Selected PDF pages 185–192 and later boiling pages; not the whole book |
| `kutateladze-borishanskiy-1958` | chandra | 94 | `KutateladzeBorishanskiy1958` | `Borishanskii1959` is a different work |
| `gelperin-1981` | chandra | 50 | `Gelperin1981` | Pages 141–190 |
| `gogonin-2023` | surya | 213 | `Gogonin2023` | HTC_04 cites Gogonin only through VDI J1 |
| `rohsenow-hartnett-cho-1998` | surya | dump covers PDF 191–511 and later phase-change pages; `summary.json` present | `RohsenowHartnettCho1998` | Chapters 4–6 plus the 34-page boiling / condensation / fluidized set |

### 4.2 `tmp/sources/thermal-exchange/boiling/OCR/`

| source-id | engine | pages | Catalog `RefKey` | Notes |
|---|---|---|---|---|
| `tobulinsky-1980` | chandra | 316 | `Tolubinsky1980` | Folder spelling keeps the historical `tobulinsky` |
| `kutateladze-1979` | chandra | 44 | `Kutateladze1979` | Selected boiling pages; cache page = printed page + 1 on opened figures |
| `kutateladze-nakoryakov-1984` | chandra | 43 | `KutateladzeNakoryakov1984` | Summary paths still point at `/app/reports/thermal-exchange/...` |
| `mikheev-1977` | surya | 8 | `Mikheev1977` | Older boiling-chapter dump; handbook Chandra dump is the later source |

`OCR-compare/{surya,chandra,mineru,qwen}/mikheev-1977/summary.json` are engine
comparison dumps, not the dataset source.

### 4.3 Quench sources used for HTC coefficients or duration

| Path | ref in summary |
|---|---|
| `tmp/sources/quenching/kobasko-heat-transfer/OCR/kobasko-ht-fundamentals/summary.json` | Kobasko fundamentals; Table 7 checkpoints |
| `.../kobasko-2020-accuracy/summary.json` | `Kobasko2020Accuracy` |
| `.../contemporary-methods/summary.json` | duration / \(\Omega\) |
| `.../basics-powder/summary.json` | Kobasko powder |
| `.../kobasko-polymer-layer/summary.json` | polymer layer |
| `.../bubble-dynamics/summary.json` | `Maniruzzaman2001`; summary source path is stale |
| `tmp/sources/quenching/salt-cooling-curves/OCR/*/summary.json` | cooling-curve work, not HTC formula proof |
| `tmp/sources/quenching/intensive-quenching/OCR/iq2-salt-solutions/summary.json` | salt IQ; `ref` empty |

## 5. Local originals already used

### 5.1 Boiling pool `tmp/sources/thermal-exchange/boiling/`

- `Основы теории теплообмена (Кутателадзе 1979).djvu`
- `Теплообмен при кипении (Толубинский 1980).pdf`
- `Тепломассообмен и волны (Кутателадзе, Накоряков 1984).djvu`
- `Основы теплопередачи (Михеев, Михеева 1977).pdf`
- `Development of new universal correlations for minimum heat flux point (Ahmad, Mayer, Hartwig, Mudawar 2024).pdf` (`AhmadMeyerHartwigMudawar2024`; cryogen \(T_{\min}\) and \(q_{\min}\))

### 5.2 Handbook pool `tmp/sources/thermal-exchange/heat-transfer/`

Handbooks: Incropera 2011, VDI 2010, Rohsenow 1998, Isachenko 1981,
Mikheev 1977 djvu, Borishansky 1958, Gelperin 1981, Gogonin 2023.

Convection papers: Whitaker 1972, Churchill–Bernstein 1977, Churchill friction
1977, Petukhov 1970, Dostál 2022, Taler 2017, Sobota 2011, Gunn 1978,
Gunn–Ahmad–Sabri 1987, Sandall 1979, Wasan 1971, Harriott 1965, Hughmark 1971,
Musschenga 1992, Ibrahim 1980, Hunziker 1958, Yakhot 1987, Ji 2012,
Kang–Yang 2017, Na–Chiou 1979.

Boiling papers: Cooper 1984, Stephan–Abdelsalam 1980, Hamilton 2005,
Agma–Yildiz 2024, Jamialahmadi 2004, Peyghambarzadeh 2014, Gu 2020,
Hoang 2017, Feng 2019, Rini 2001.

Quenching HTC papers: Price–Fletcher 1980, Hernandez-Morales–Brimacombe–Hawbolt
1992 (not read by OCR yet).

### 5.3 Sources that printed the formulas now in session docs

`Incropera2011`, `VDI2010`, `Whitaker1972`, `Mikheev1977`,
`IsachenkoHeatTransfer`, `Tolubinsky1980`, `Kutateladze1979`, `Cooper1984`,
`StephanAbdelsalam1980`, `Petukhov1970`, `Churchill1977Friction`,
`ChurchillBernstein1977`, `Gunn1978`, `GunnAhmadSabri1987`,
`HamiltonKedzierskiKaul2005`, `JamialahmadiHelalizadehMullerSteinhagen2004`,
`KobaskoHtFundamentals`, `Kobasko2020Accuracy`, `SandallHanna1979`.

Wakao–Funazkri stays cited as `WakaoFunazkri1978` from the catalog; the local
Wakao paper is not in the two HTC pools above.

## 6. What rests

### 6.1 Catalog gaps

Catalog keys `KutateladzeBorishanskiy1958`, `KutateladzeNakoryakov1984`,
`Gogonin2023`, and `Gelperin1981` were added on 2026-12-26.

`RohsenowHartnettCho1998` is catalog index 180.

Resolve the Rini catalog / PDF author spelling before any new citation.

### 6.2 OCR and page-image gaps

| Source | Rest |
|---|---|
| Kang–Yang 2017 | PDF and pdftotext orientation exist. No OCR folder. Catalog says no closed Nu adopted |
| Na–Chiou 1979 | Same |
| Rohsenow 1998 | Chapters 4–6 OCR plus the 34 phase-change pages. Remainder of the handbook unread |
| Hamilton 2005 | Dump covers 18 pages. Pass-2 skipped later PDF pages |
| Agma–Yildiz 2024 | Dump covers 4 pages |
| Isachenko 1981 | 50 selected pages. Checklist: `page-p268`–`p272` absent; chapter 13 before Fig. 13.14 still `survey` |
| Incropera / VDI | Selected pages only. Later figure pass still opens H2 and Fig. 10.4 |
| Nakoryakov summary paths | Repair `/app/reports/...` paths if a later OCR job reuses that summary |
| Mikheev boiling `OCR/mikheev-1977` | Surya dump; use the handbook Chandra dump for Russian formula text |

### 6.3 Figure reads still open

The working list is the figure checklist. Stored so far: Tolubinsky Figs. 56,
57, 58, 59, 63, and 64, and the printed nucleate checkpoints. Figs. 50 and 51
are skipped schematics. Still open: Tolubinsky 65–69 and 60–62; Kutateladze
1979 Figs. 21.1, 21.10, 21.11, 22.1 and the caption rows; Borishansky
12-1–12-10; Nakoryakov 14.x; later Mikheev, Isachenko, VDI H2, Incropera
Fig. 10.4, Jamialahmadi and the other papers.

The nucleate-boiling specs already read the shared JSON. Figure reads stay
out of the checkpoint register.

### 6.4 Originals that would unblock omitted formulas

Kandlikar 2001, Henry 1973, Klimenko 1981, Berenson 1961, Kutateladze 1952,
Borishanskii 1959, Wen–Yu 1966, Yang–Maas 1994, Kovalev 2001, Dorfman 1963,
Bjorklund–Kays 1959, Owen 1952, Yuge 1960, Webb–Eckert–Goldstein 1971, and a
page that prints Labuntsov \(l_*\) / \(w_*\).

### 6.5 Code and dataset rests after the build

- Specs already read the shared JSON
- Hamilton, Labuntsov nucleate, Sandall, and annulus / coil zones stay deferred. CHF is `POST /thermodynamics/chf`
- CHECKLIST PHASE 6 boxes mark code presence. A checked box is not formula proof
- `heat-treatment/index.json` still has empty `quench-htc-profile` entries

Source-extractor remains deferred. Figure digitization continues on the
current Python / OCR stack.
