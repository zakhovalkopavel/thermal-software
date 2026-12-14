# Aqueous phase diagrams — open items

## Extracted (review in SE)

- [ ] **MgCl2-H2O** — candidate with `axisPointers: true`. Refine freezing seeds in
  SE if a branch still wanders, then `make apd-promote SYSTEM=MgCl2-H2O`.

## Next configs

- [ ] **CaCl2-H2O** — Figs. 49–50 on p. 26; Fig. 51 on p. 27. Fig. 48 on p. 26 is MgCl₂.
- [ ] **NaCl-H2O**, **KCl-H2O** — plates on pp. 21–22; captions on p. 20.
- [ ] Nitrates / nitrites / carbonates, plus LiCl and NaOH — plates in
  [`docs/scripts/heat-treatment/AQUEOUS_PHASE_DIAGRAMS.md`](../../../docs/scripts/heat-treatment/AQUEOUS_PHASE_DIAGRAMS.md).
- [x] Handbook figure index and analysis of every presented water–salt system.
  MgCl₂·6H₂O–MgCl₂·4H₂O stays 116.7 °C. `make apd-crop` writes the plate crops
  and Water–salt drafts named salt-first, such as `NaCl-H2O`. Opening a crop draft shows the plate scan before axes
  exist. `make apd-extract-batch` extracts every draft that still has no curves.
  A pending system with no binary config is reported and left unchanged.

## Scope

Chlorides, nitrates, nitrites of Na/K/Ca/Mg; carbonates of Na/K.
Deliverable: binary grid slices — **freezing** (SLE, hydrate ranges in
`verbatim.solidRanges`) + **boiling** (VLE). Not SPE point tables from plots.

## Config pattern

1. Seed **boiling** (`phase: "boiling"`, end at pure-water 100 °C → high-c end).
2. Seed **freezing** as consecutive `liquidus` segments; each `phase` = solid in
   that wt% interval (ice / hydrates); invariants = range boundaries.
3. Copy ranges into `verbatim.solidRanges` for the system file.
