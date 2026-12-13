# Aqueous phase diagrams — open items

## Extracted (review in SE)

- [ ] **h2o-mgcl2** — candidate with `axisPointers: true`. Refine freezing seeds in
  SE if a branch still wanders, then `make apd-promote SYSTEM=h2o-mgcl2`.

## Next configs

- [ ] **h2o-cacl2** — pool `CaCl2.png` (printed p. 26); same calibrate → extract flow.
- [ ] **h2o-nacl**, **h2o-kcl** — handbook p. 20 (DjVu render + crop).
- [ ] Nitrates / nitrites / carbonates — pages in
  [`docs/scripts/heat-treatment/AQUEOUS_PHASE_DIAGRAMS.md`](../../../docs/scripts/heat-treatment/AQUEOUS_PHASE_DIAGRAMS.md).

## Scope

Chlorides, nitrates, nitrites of Na/K/Ca/Mg; carbonates of Na/K.
Deliverable: binary grid slices — **freezing** (SLE, hydrate ranges in
`verbatim.solidRanges`) + **boiling** (VLE). Not SPE point tables from plots.

## Config pattern

1. Seed **boiling** (`phase: "boiling"`, end at pure-water 100 °C → high-c end).
2. Seed **freezing** as consecutive `liquidus` segments; each `phase` = solid in
   that wt% interval (ice / hydrates); invariants = range boundaries.
3. Copy ranges into `verbatim.solidRanges` for the system file.
