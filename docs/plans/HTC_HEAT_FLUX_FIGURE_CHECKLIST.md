# Checklist: heat-flux and HTC figures to numerize

Working list for [`HTC_HEAT_FLUX_FIGURE_DIGITIZATION.md`](HTC_HEAT_FLUX_FIGURE_DIGITIZATION.md).
Tick a row only after the overlay is accepted and the read is in
`shared/processed/heat-transfer/`.

States: `shared` stored · `calibrated` axes checked, marks not accepted ·
`opened` page looked at · `caption` caption read · `survey` open the page
image · `skip` no axes to read · `later` after the current pass.

Cache roots:

- Tolubinsky: `tmp/sources/thermal-exchange/boiling/OCR/tobulinsky-1980/cache/`
- Kutateladze 1979: `tmp/sources/thermal-exchange/boiling/OCR/kutateladze-1979/cache/`
- Nakoryakov 1984: `tmp/sources/thermal-exchange/boiling/OCR/kutateladze-nakoryakov-1984/cache/`
- Borishansky 1958: `tmp/sources/thermal-exchange/heat-transfer/OCR/kutateladze-borishanskiy-1958/cache/`
- Mikheev, Isachenko, VDI, Incropera, papers: `tmp/sources/thermal-exchange/heat-transfer/OCR/<id>/cache/`

For the three Russian books below, scan page = printed page + 1 on the
figures already opened. Confirm every other printed page on the image.

## Current pass — Tolubinsky 1980

| Figure | Printed | Cache | What is plotted | State |
|---|---|---|---|---|
| 50 | 126 | `page-p126-300dpi.png` | schematic boiling regimes; \(\lg q\) and \(\lg \Delta T\) have no numeric ticks | skip |
| 51 | 127 | `page-p127-300dpi.png` | schematic boiling curves [155]; no numeric ticks | skip |
| 56 | 136 | `page-p136-300dpi.png` | water \(\alpha\) vs \(q\); \(p=0.4\) MPa, \(\Delta T_{нед}=20\) K; three tube finishes | shared |
| 57 | 136 | `page-p136-300dpi.png` | helium \(q\) vs \(\Delta T_c\); \(p=0.1\) MPa; \(R_z=1,5,10\) μm | shared |
| 58 | 150 | `page-p150-300dpi.png` | \(w''\), \(\alpha_э\), \(\alpha_р\) vs bulk subcooling; \(p=0.1\) MPa, \(q=0.47\) MW/m² | shared |
| 59 | 150 | `page-p150-300dpi.png` | same series vs pressure; \(\Delta T_{нед}=20\) K | shared |
| 63 | 157 | `page-p157-300dpi.png` | alcohol HTC in generalized coordinates; \(Nu Pr^{-0.2}\) vs \(K=q/r\rho_n w''\); markers 1–8 stored; calculated line (V.24) and \(\pm 25\%\) unread | shared |
| 64 | 158 | `page-p158-300dpi.png` | refrigerant HTC in generalized coordinates; \(Nu Pr^{-0.2}\) vs \(K=q/r\rho_n w''\); markers 1–6 stored; calculated line (V.24) and \(\pm 25\%\) unread | shared |
| 65 | 159 | `page-p159-300dpi.png` | benzene, propane and carbon tetrachloride HTC, generalized | shared |
| 66 | 160 | `page-p160-300dpi.png` | methane, ethane and ethylene HTC, generalized | shared |
| 67 | 161 | `page-p161-300dpi.png` | water HTC, generalized; saturated and subcooled | shared |
| 68 | 162 | `page-p162-300dpi.png` | nitrogen \(\alpha\) vs \(q\), four heater metals; \(p=0.1\) MPa | shared |
| 69 | 163 | `page-p163-300dpi.png` | nitrogen HTC, generalized; tests of Fig. 68 | shared |
| 60, 61 | 152, 153 | matching `page-pNNN` | bubble growth speed \(w''\), mm/s, vs \(\Pi=p_{кр}/p\); not HTC | shared |
| 62 | 154 | `page-p154-300dpi.png` | \(w''\) vs \(\Pi\) | caption |

Figs. 56–61 and 63–69 dataset:
`shared/processed/heat-transfer/tolubinsky1980/figure-reads.json`.
The Fig. 68 flux axis runs from \(4\cdot 10^3\) to \(10^5\) W/m²; the first read was ten times too high
and was corrected on 30 December 2026. Fig. 57 stores 49 markers. Fig. 63 stores 146 experimental markers in eight
series. Fig. 64 stores 112 experimental markers in six series. Legend marks
are omitted. The Fig. 63 and Fig. 64 calculated lines and \(\pm 25\%\) dashes
stay unread. The Fig. 57 caption sits under Fig. 56.
Do not use the Chandra tables on `page-0150.txt`. Chandra `page-0136.txt`
swapped the Fig. 56 and Fig. 57 captions; the page image is the source.

## Current pass — Kutateladze 1979

OCR folder `kutateladze-1979`. Crop notes for the calibrated rows are in the plan.

| Figure | Printed | Cache | What is plotted | State |
|---|---|---|---|---|
| 21.1 | 281 | `page-p282-300dpi.png` | water, large volume: markers of \(\alpha\cdot 10^{-3}\) vs \(q\cdot 10^{-5}\) and vs \(\Delta T\) | opened |
| 21.2 | 282 | `page-p283-300dpi.png` | convection to film boiling, benzene; check whether axes are numeric | caption |
| 21.10 | 290 | `page-p291-300dpi.png` | water, atmospheric, \(\alpha\) vs \(q\), seven heaters | shared |
| 21.11 | 291 | `page-p292-300dpi.png` | water, \(p=98\cdot 10^3\) Pa, \(\alpha\) vs \(q\), heater duration I–IV | calibrated |
| 21.12 | 292 | `page-p293-300dpi.png` | \((\alpha/q^{0.7})_p/(\alpha/q^{0.7})_{p*}\) vs \(p/p_{кр}\) | caption |
| 21.13 | 292 | `page-p293-300dpi.png` | water boiling line and nitrogen barbotage \(\alpha\) vs speed | caption |
| 21.14 | 293 | `page-p294-300dpi.png` | barbotage \(\alpha\) vs speed, three pressures | caption |
| 21.15 | 293 | `page-p294-300dpi.png` | barbotage \(\alpha\) vs speed, four gases | caption |
| 21.16 | 293 | `page-p294-300dpi.png` | barbotage \(\alpha\) vs speed, water and glycerine | caption |
| 21.17 | 294 | `page-p295-300dpi.png` | generalized barbotage HTC | caption |
| 21.18 | 294 | `page-p295-300dpi.png` | generalized developed nucleate HTC, several fluids | caption |
| 21.19 | 295 | `page-p296-300dpi.png` | circulating boiling, water and 20% NH₄NO₃, \(\alpha\) vs \(q\) | opened |
| 21.20 | 296 | `page-p297-300dpi.png` | \(\alpha\) versus \(\alpha_{00}/\alpha_0\); read the axes on the image | caption |
| 21.21 | 296 | `page-p297-300dpi.png` | \(\alpha/q^{0.7}\) vs \(q\) and speed, water in a tube, \(2\cdot 10^5\) Pa | caption |
| 21.22 | 299 | `page-p300-300dpi.png` | film-boiling coefficient \(\beta_1\) | caption |
| 21.23 | 299 | `page-p300-300dpi.png` | film boiling, flow speed | caption |
| 22.1 | 304 | `page-p305-300dpi.png` | water \(\alpha\) vs \(q\), stretched near-critical regime | calibrated |
| 22.5 | 307 | `page-p308-300dpi.png` | first critical heat flux vs heater size | caption |
| 22.9 | 312 | `page-p313-300dpi.png` | critical flux, subcooled free convection | caption |
| 22.10 | 313 | `page-p314-300dpi.png` | critical-flux comparison with (22.7.2) | caption |
| 22.13 | 315 | `page-p316-300dpi.png` | critical flux vs quality, water in a tube | caption |
| 22.18 | 318 | `page-p319-300dpi.png` | critical flux vs alcohol concentration | caption |
| 22.24 | 321 | `page-p322-300dpi.png` | critical flux, sodium | caption |
| 22.25 | 322 | `page-p323-300dpi.png` | critical flux, cesium | caption |

Skip unless a later pass needs the drawing: Figs. 21.3, 21.8, 22.7, 22.11,
22.21 are schemes or photographs. Figs. 21.4, 21.7, 21.9, 21.24, 21.26,
21.27, 22.3, 22.4, 22.6, 22.8, 22.12, 22.14–22.17, 22.19, 22.20, 22.22,
22.23 are not \(q\) or \(\alpha\) plots of the boiling HTC; open one only if
its page image shows those axes.

Fig. 21.10 is confirmed: 63 marks in seven series, stored in SI units. Fig. 21.11 Hough marks included a false point on the
bottom axis and missed edge circles. Fig. 22.1 missed the leftmost and
several plateau circles. Neither list is stored.

Fig. 21.11 series, from the caption: I freshly polished tube; II prolonged
boiling; III technically clean tube; IV the same tube after several days.
Fig. 21.19 is circulating boiling. Fig. 22.1 pressure is not printed.
Do not use the Chandra tables on `page-0291.txt` and `page-0305.txt`.

## Current pass — Borishansky 1958

Catalog key `KutateladzeBorishanskiy1958`. Handbook OCR folder `kutateladze-borishanskiy-1958`.

| Figure | Printed | Cache | What is plotted | State |
|---|---|---|---|---|
| 12-1 | 173 | `page-p174-300dpi.png` | schematic \(q(\Delta t)\), water, 1 ata | opened |
| 12-2 | 173 | `page-p174-300dpi.png` | schematic \(\alpha(q)\), water, 1 ata | opened |
| 12-3 | 175 | `page-p176-300dpi.png` | calculated \(\alpha\) vs \(q\), oxidized steel tubes, formula (12-6) | calibrated |
| 12-4 | 181 | `page-p182-300dpi.png` | \(\alpha/q^{0.7}\) vs quality, tube, 170 kgf/cm² | caption |
| 12-5 | 182 | `page-p183-300dpi.png` | critical heat flux vs pressure, water | caption |
| 12-6 | 183 | `page-p184-300dpi.png` | end of nucleate boiling, magnesium amalgam | caption |
| 12-7 | 184 | `page-p185-300dpi.png` | critical flux vs approach speed, water | caption |
| 12-8 | 184 | `page-p185-300dpi.png` | same, graphite surfaces | caption |
| 12-9 | 185 | `page-p186-300dpi.png` | critical flux in a tube vs pressure, mass velocity, enthalpy | caption |
| 12-10 | 185 | `page-p186-300dpi.png` | approach-speed effect, isopropyl alcohol | caption |

Fig. 12-3 axes already read: \(q\cdot 10^{-3}\) kcal/(m²·h) and
\(\alpha\cdot 10^{-3}\) kcal/(m²·h·°C); pressures 10, 20, 40, 60, 100, 140,
180 ата. Store SI with \(1\,\mathrm{kcal/(m^2 h)} = 1.163\,\mathrm{W/m^2}\)
and \(1\,\mathrm{kcal/(m^2 h °C)} = 1.163\,\mathrm{W/(m^2 K)}\). Sample the
curves off the station columns. The alpha-labelled crops
`b12_3-alpha-q*.png` have not been read. At \(q=50\) the drawn \(\alpha\)
span is about 9–13 on the printed scale, not the first seven candidate marks.

## Current pass — Nakoryakov 1984

Catalog key `KutateladzeNakoryakov1984`. OCR folder `kutateladze-nakoryakov-1984`.

| Figure | Printed | Cache | What is plotted | State |
|---|---|---|---|---|
| 14.1 | 250 | `page-p251-300dpi.png` | \(q\) vs \(\Delta T\), water boiling curve | opened |
| 14.2 | 250 | `page-p251-300dpi.png` | \(\alpha\) vs \(q\), water, atmospheric | calibrated |
| 14.4 | 251 | `page-p252-300dpi.png` | \(\alpha\) vs \(\Delta T\) from Fig. 14.2 | caption |
| 14.10 | 258 | `page-p259-300dpi.png` | reprint of Fig. 21.11; \(\alpha\) in kW/(m²·K) | opened |
| 14.11 | 260 | `page-p261-300dpi.png` | reprint class of Fig. 21.12 | caption |
| 14.12 | 261 | `page-p262-300dpi.png` | reprint class of Fig. 21.13 | caption |
| 14.13 | 261 | `page-p262-300dpi.png` | reprint class of Fig. 22.1; markers look filled | opened |
| 14.14 | 262 | `page-p263-300dpi.png` | developed nucleate boiling and barbotage | caption |
| 14.15 | 263 | `page-p264-300dpi.png` | reprint of Fig. 21.19 | opened |
| 14.16 | 264 | `page-p265-300dpi.png` | reprint class of Fig. 21.21 | caption |

Skip: Figs. 14.3, 14.5, 14.6, 14.8 are photographs, schemes, or profiles.
Fig. 14.2 detector kept 25 marks; false marks sat on the dash-dot line and
on letter Д, and filled nucleate circles that touch the curve were missed.
Compare each reprint with the 1979 drawing before storing a second read.

## Transition boiling and quenching

Confirmed on the Figures screen. Each row is stored in
`shared/processed/heat-transfer/<source-id>/figure-reads.json`.

| Source id | Figure | Printed | What is plotted | Marks | State |
|---|---|---|---|---|---|
| `buiDhir1985` | 3 | 758 | \(q(\Delta T)\), water, vertical copper, mirror and emery 600 | 38 | shared |
| `buiDhir1985` | 4 | 758 | same, oxidized and clean | 38 | shared |
| `buiDhir1985` | 5 | 758 | same, three deposits | 61 | shared |
| `petersonBajorek2002` | 4 | 9 | \(T(t)\), 316 stainless steel, four quenches | 1135 | shared |
| `petersonBajorek2002` | 5 | 9 | \(q(T_w)\) of the Fig. 4 quenches | 1058 | shared |
| `petersonBajorek2002` | 6 | 9 | \(T_{\min}\) vs wall \(k\rho c_p\) | 28 | shared |
| `petersonBajorek2002` | 7 | 9 | \(T_{\min}\) vs pressure | 116 | shared |
| `petersonBajorek2002` | 8 | 10 | \(T_{\min}\) vs subcooling | 51 | shared |
| `kalinin1987` | 47a, 47b | 317 | \(q(\Delta T)\), nitrogen, bare and coated walls | 88 | shared |
| `kalinin1987` | 47c, 47d | 317 | \(q(\Delta T)\), n-pentane, surface finishes | 91 | shared |
| `kalinin1987` | 47e, 47f | 317 | \(q(\Delta T)\), water and Freon-113 | 67 | shared |
| `zakharchenko2014` | 1.3 | 27 | \(\alpha(T_w)\), oxidized and clean steel, 20 °C water | 21 | shared |
| `zakharchenko2014` | 2.18–2.20 | 70, 71 | \(T_w(t)\), rail joint bars under water jets | 452 | shared |
| `elkassabgiLienhard1988` | 3–6 | 481 | peak flux ratio vs subcooling; isopropanol, methanol, R113, acetone | 279 | draft marks on the Figures screen |

Bui–Dhir runs 49 and 50 are each drawn in two figures. Count a run once.
The rail curves are jet cooling and give no pool-boiling end point.

## Later pass — other local sources

Open these after the current pass. Confirm the printed page on the image.

| Source | Figures | Cache hint | State |
|---|---|---|---|
| Mikheev 1977 | 4-14 on printed p. 128, cache `page-p128-300dpi.png`: grouped boiling HTC vs \(\rho''/\rho'\). Then 4-15 other fluids; 4-16 \(\alpha/q^{2/3}\) vs \(p\); 4-17 water at several \(g/g_0\); 4-18 to 4-20 film boiling | cache `page-p128` onward; confirm later printed pages | opened |
| Isachenko, Osipova 1981 | 13.14 on printed p. 267, cache `page-p267-300dpi.png`: bundle \(\alpha\cdot 10^{-3}\) vs \(q\cdot 10^{-4}\). Then 13.20 boiling/non-boiling \(\alpha\) ratio; 13.21 \(\alpha\) vs \(p\); 13.26 \(q_{кр1}\), \(\Delta t_{кр1}\), \(\alpha_{кр1}\) vs \(p\); 13.27–13.30 critical flux | cache present for `page-p264`–`p267` and `page-p273`–`p279`; `page-p268`–`p272` were absent | opened |
| Isachenko chapter 13 before Fig. 13.14 | Chandra captions for Figs. 13.1–13.13 were not recovered, and many chapter pages are missing from the OCR summary | survey the page images | survey |
| VDI 2010 H2 | Fig. 2 \(q(\Delta T)\); Figs. 5–10 and 12 \(\alpha\) and exponent \(n\); Figs. 13–17 and 20 \(\alpha\) vs \(q\); Figs. 22–25 and 28 mixture \(\alpha\); Figs. 30–32 \(q_{crit}\) | `page-p781-300dpi.png` onward; printed page is on the image, for example Fig. 20 sits on cache page 800 and printed page 777 | caption |
| Incropera 2011 | Fig. 10.4 boiling curve, water, 1 atm, \(q_s''\) vs \(\Delta T_e\); printed p. 658 | `page-p684-400dpi.png` | opened |
| Jamialahmadi 2004 | Fig. 5 electrolyte HTC; Figs. 12–14 measured and predicted HTC | `page-p6`, `page-p11`–`page-p13` | caption |
| Gu et al. 2020 | Figs. 6–9 and 12 heat-flux partitions | paper cache | caption |
| Hoang et al. 2017 | Figs. 4–8 boiling curves and wall heat flux | paper cache | caption |
| Feng et al. 2019 | Fig. 7 \(q_w\) and \(h\); Figs. 11 and 13 heat flux | paper cache | caption |
| Agma Yildiz 2024 | survey figure captions on the page images | paper OCR | survey |

Jamialahmadi prints figures and no calculated \(\alpha\) table. Peyghambarzadeh
2014 figures found so far are bubble diameter, photographs, and properties,
not an HTC plot. Kobasko Fig. 1 \(q_{cr1}\) is already
`shared/processed/heat-treatment/quenchant-model-parameters/q_cr1_concentration.json`.

## Session checklist

- [x] Specs read the shared JSON
- [ ] Tolubinsky Fig. 62; Figs. 50–51 skipped; Figs. 56–61 and 63–69 shared
- [ ] Kutateladze 1979 Figs. 21.1, 21.11, 22.1, then the caption rows
- [ ] Borishansky 1958 Fig. 12-3, then 12-1, 12-2, 12-4 to 12-10
- [ ] Nakoryakov 1984 Figs. 14.1, 14.2, 14.4, then the reprints
- [x] `RefKey` for Borishansky 1958 and Nakoryakov 1984
- [x] Transition boiling and quenching: Bui–Dhir, Peterson–Bajorek, Kalinin Fig. 47, Zakharchenko
- [ ] Later-pass sources
- [x] Docker test of the nucleate-boiling specs
