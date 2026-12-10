# Thermosolver — architecture diagrams

Compact Mermaid schemes for a wide screen (~16:9). Redis omitted.

**Slides (present in browser):** [`presentation-slides.html`](./presentation-slides.html) — ← → or space to change slide.

**Icons:** one shared SVG sprite (same symbols as [`roadmap-phases.html`](./roadmap-phases.html) / [`modules-uml.html`](./modules-uml.html)) — `bolt`, `brick`, `flame`, `therm`, `folder`, `doc`, `scan`, `eye`, …

---

## 0. Thermosolver architecture (title scheme)

Layered scheme on the title slide:

1. **Sources** (books/papers + sites/repos joined) → **Python / OCR** (+ source-extractor ahead)  
2. **`shared/processed/`** — green runtime datasets · amber numerized source packs kept  
3. **Algorithm families** — Thermodynamics · Refractory · Combustion · Solids heat transfer · Numerics  
4. **Runtime** — nginx · frontend · backend · module roles · roadmap destination  

---

## 2. Algorithm groups (detail)

One group per section. Each algorithm is a list item. No abbreviations; Thermal distribution (not “Luikov”).

### Thermodynamics
Gas / fluid / solid properties → convection → radiation.

- NASA-7 / NASA-9 and DIPPR heat capacity, enthalpy, entropy, Gibbs energy
- Helmholtz / Peng–Robinson density
- Chapman–Enskog / Chung / CoolProp viscosity and thermal conductivity
- Chapman–Enskog diffusivity
- Reynolds, Prandtl, Grashof, Rayleigh
- Nusselt → heat-transfer coefficient
- Hottel–Mikheev gas emissivity

### Refractory
Mix design and high-temperature material behaviour.

- Fired mix composition
- Lever-rule / CALPHAD phase equilibrium
- Refractoriness
- CPM / Furnas packing
- Andreasen / Funk–Dinger particle-size distribution
- Blend optimizer
- Water demand and shrinkage
- Lakatos / Fluegel / Vogel–Fulcher–Tammann glass viscosity
- Slag viscosity (Iida / Nakamoto, …)

### Combustion
Fuel conversion and flue gas.

- Solid direct / two-step
- Fluid combustion
- Kinetic bed and kinetics
- Product equilibrium / flame
- Enthalpy core

### Solids heat transfer
Walls, metals, transient fields.

- Multilayer wall heat-transfer coefficient
- Recuperator heat-transfer coefficient
- ASM metal thermal conductivity / heat capacity / coefficient of thermal expansion / density
- kCT56 carbon-steel thermal conductivity
- Thermal distribution transient conduction (boundary conditions I / III)

### Numerics and data
Shared evaluation and solvers.

- `CompoundPropertyResolver` (all equation values)
- Closed-form integrals
- Brent / Nelder–Mead / regression wrappers

---

## 2b. Algorithm interaction

```mermaid
%%{init: {"flowchart": {"nodeSpacing": 18, "rankSpacing": 22, "padding": 8}}}%%
flowchart TB
  T1["1 · Foundation"]
  subgraph F[" "]
    direction LR
    RES[CompoundPropertyResolver]
    NUM[Numeric solvers]
  end

  T2["2 · Properties"]
  subgraph P[" "]
    direction LR
    GP[Gas heat capacity · enthalpy · entropy · density]
    TR[Transport viscosity · thermal conductivity · diffusivity]
    MT[Metals thermal conductivity · heat capacity]
    MX[Mix composition]
  end

  T3["3 · Derived"]
  subgraph D[" "]
    direction LR
    DN[Reynolds · Prandtl · Nusselt · heat-transfer coefficient]
    RD[Radiation emissivity]
    PE[Phase equilibrium · packing · viscosity]
  end

  T4["4 · Process"]
  subgraph X[" "]
    direction LR
    CB[Combustion]
    TE[Thermal exchange]
  end

  T5["5 · Applications"]
  subgraph A[" "]
    direction LR
    RC[Recuperator]
    TD[Thermal distribution]
  end

  T1 --- F
  RES --> GP & TR & MT
  NUM -.-> GP & PE & CB & RC
  T2 --- P
  GP --> DN & RD & CB
  TR --> DN & CB
  MX --> PE
  T3 --- D
  DN --> TE & TD
  RD --> TE
  PE --> TE
  MT --> TE & TD
  T4 --- X
  CB --> RC
  TE --> RC
  T5 --- A

  classDef title fill:none,stroke:none,color:#9fb2cc,font-weight:bold
  class T1,T2,T3,T4,T5 title
  style F stroke-dasharray: 6 4, stroke:#7fd4ff, fill:#0f1a2a
  style P stroke-dasharray: 6 4, stroke:#7fd4ff, fill:#0f1a2a
  style D stroke-dasharray: 6 4, stroke:#7fd4ff, fill:#0f1a2a
  style X stroke-dasharray: 6 4, stroke:#7fd4ff, fill:#0f1a2a
  style A stroke-dasharray: 6 4, stroke:#7fd4ff, fill:#0f1a2a
```

Reading order:

1. **Foundation** — resolver evaluates every equation value; numeric solvers used where a root / fit is needed  
2. **Properties** — gas, transport, metals, mix (all via resolver)  
3. **Derived** — dimensionless groups + heat-transfer coefficient, gas radiation, refractory phase/packing/viscosity  
4. **Process** — combustion (needs gas + transport); thermal exchange (needs heat-transfer coefficient, emissivity, metals, refractory)  
5. **Applications** — recuperator (combustion + exchange); Thermal distribution (heat-transfer coefficient + metals)

---

## 3. Sources — books & papers

Handbooks, atlases, monographs:

- Perry's Chemical Engineers' Handbook
- CRC Handbook of Chemistry and Physics
- Poling, Prausnitz, O'Connell — The Properties of Gases and Liquids
- Yaws — Chemical Properties Handbook; Thermophysical Properties of Chemicals and Hydrocarbons
- Slag Atlas (VDEh)
- NIST-JANAF Thermochemical Tables
- NASA Glenn thermo reports (NASA-7) and Burcat / NASA-9 databases
- ASM Handbook Volume 1
- VDI Heat Atlas
- White — Viscous Fluid Flow
- Incropera et al. — Fundamentals of Heat and Mass Transfer
- Zabransky et al. — Heat Capacity of Liquids
- TRC — Thermodynamics of Organic Compounds in the Gas State
- Luikov — Analytical Heat Diffusion Theory

Scientific papers and NSRDS reports:

- Lakatos, Johansson, Simmingsköld — glass viscosity–temperature relations
- Fluegel — glass viscosity model
- Iida, Nakamoto, Kekkonen — slag viscosity
- Holland–Powell, Mao, Abdul, Robie–Hemingway, Yazhenskikh… — oxide / mineral thermodynamics
- Whitaker — Nusselt correlations
- Mikheev & Mikheeva — Fundamentals of Heat Transfer (radiation HTC)
- Huber, Chung, Lemmon — gas viscosity / thermal conductivity
- Benson & O'Neal — NSRDS-NBS 21 (kinetics)
- Stern & Weise — NSRDS-NBS 7 / 30 (salt decomposition)
- NSRDS-NBS 61 (Janz et al.) — phase / eutectic cross-checks
- Basu, Turns, Laurendeau, Higman… — combustion texts

Cited in code via `RefKey` / `shared/references/references.json`.

---

## 3b. What data we take from each source

Text slide (not a scheme). Only sources we actually use.

| Source | Data we use |
|--------|-------------|
| **Perry's Chemical Engineers' Handbook** (7th–9th eds.) | Ideal-gas and liquid heat-capacity fits (DIPPR forms); vapor viscosity and thermal-conductivity correlations |
| **CRC Handbook of Chemistry and Physics** (95th ed.) | Melting/boiling and other scalar constants; standard formation thermo; solid densities |
| **Poling, Prausnitz, O'Connell — The Properties of Gases and Liquids** (5th ed.) | Ideal-gas Cp databank; Lennard-Jones σ and ε/k for transport |
| **Yaws — Chemical Properties Handbook** (1999) and **Thermophysical Properties of Chemicals and Hydrocarbons** (2014) | Critical properties, boiling points, formation data; OCR’d handbook tables |
| **Slag Atlas** (2nd ed., VDEh) | Binary and ternary oxide phase diagrams (digitised curves) |
| **NSRDS-NBS 61** (Janz et al.) | Phase / eutectic cross-checks for diagram extraction |
| **NIST-JANAF Thermochemical Tables** (4th ed., Chase) | Tabulated Cp, enthalpy, entropy, formation data; table ids linked to compounds |
| **NASA TM-2002-211556** (NASA-7) and **Burcat / NASA-9** (ANL-05/20, RP-1311 set) | Polynomial coefficients for Cp, H, S, G of gases |
| **ASM Handbook Volume 1** | Alloy thermal conductivity, heat capacity, CTE, density vs temperature |
| **VDI Heat Atlas** (2nd ed.) | PPDS-style viscosity, thermal conductivity, density, vapor-pressure fits |
| **White — Viscous Fluid Flow** (3rd ed.) | Sutherland and related dilute-gas transport parameters |
| **Incropera et al. — Fundamentals of Heat and Mass Transfer** | Supporting λ / μ tables and heat-transfer correlations |
| **Zabransky et al. — Heat Capacity of Liquids** | Liquid heat-capacity recommended values |
| **TRC — Thermodynamics of Organic Compounds in the Gas State** | Organic gas-phase heat-capacity data |
| **Lakatos, Johansson, Simmingsköld — glass viscosity papers (1976)** | Soda-lime glass VTF / isokom viscosity model |
| **Fluegel — Glass viscosity (2007)** | Broad silicate glass viscosity model |
| **Iida · Nakamoto · Kekkonen** (slag viscosity) | Molten slag / aluminosilicate viscosity models in use or OCR’d for next models |
| **Holland–Powell, Mao, Abdul, Robie–Hemingway, Yazhenskikh…** | Oxide and mineral thermodynamic assessments for phase equilibrium |
| **Whitaker (1972)** | Forced-convection Nusselt correlations |
| **Mikheev & Mikheeva — Fundamentals of Heat Transfer** | Gas radiation emissivity / radiation HTC |
| **Huber · Chung · Lemmon** | Gas viscosity and thermal-conductivity correlations |
| **Benson & O'Neal — NSRDS-NBS 21** | Gas-phase unimolecular kinetics (decomposition temperature estimation) |
| **Stern & Weise — NSRDS-NBS 7 / 30** | High-temperature sulfate / carbonate salt decomposition equilibria |
| **Luikov — Analytical Heat Diffusion Theory** | Transient conduction solutions (plates, cylinders, spheres, BCs) |
| **Basu, Turns, Laurendeau, Higman…** (combustion texts) | Fuel presets and bed / gas-phase kinetic parameters |

---

## 4b. Sites & repos — links and what we use

Text slide (not a scheme). Only digital sources we actually pull from.

| Source | URL | What it is / what we take |
|--------|-----|---------------------------|
| **CalebBell/chemicals** | https://github.com/CalebBell/chemicals | Open dump of handbook/correlation tables (CRC, Perry, Poling, Yaws, TRC, VDI PPDS, …). We pin a commit and merge rows into `compound-data/` as `EquationValue`s |
| **py-janaf** | https://github.com/n-takumasa/py-janaf | Corrected machine-readable NIST-JANAF table files. We parse to `shared/processed/JANAF/` and attach table ids on compounds |
| **CoolProp** | https://github.com/CoolProp/CoolProp | Open thermophysical library (Helmholtz EOS JSON packs). We use fluid/mixture data for density and transport where linked |
| **Caltech Shock and Detonation Toolbox** | https://shepherd.caltech.edu/EDL/PublicResources/sdt/thermo.html | Hosts NASA-7 / NASA-9 coefficient files we parse into `shared/processed/NASA/` |
| **Burcat thermo (ELTE)** | https://respecth.elte.hu/burcat.php | Extended NASA-9 polynomial database (`NEWNASA.TXT`) used as an additional NASA-9 source |
| **PubChem** | https://pubchem.ncbi.nlm.nih.gov (PUG REST / PUG View) | Compound identifiers: CAS, CID, InChIKey, SMILES; experimental property cues for enrichment / decomposition scan |
| **NIST Chemistry WebBook** | https://webbook.nist.gov/chemistry/ | Shomate heat-capacity coefficients and reference property fits pulled via chemicals tables / checks |
| **NIST-JANAF website** | https://janaf.nist.gov | Official JANAF HTML/TXT tables; cross-check and provenance alongside py-janaf |
| **NIST Cryogenic Materials** | https://trc.nist.gov/cryogenics/materials | Cryogenic solid/fluid property reference data used where cited |
| **NIST Molten Salts Database** | https://data.nist.gov/pdr/lps/ark:/88434/mds2-2298 | Molten-salt property reference (formerly SRD 27) for salt-related data |

Pipeline in one line: **repos + APIs → Python (parse / OCR / merge) → `shared/processed/` → NestJS APIs / frontend.**

---

## 5. Datasets built

All under `shared/processed/`. Presentation uses **3-column tiles**. Colour only (no Direct/Source badges): **green** = Nest / runtime · **amber** = numerized source kept after building.

### Direct runtime use

- **★ compound-data/** — ~19.3k compounds · EquationValue bank Nest reads for properties  
- **★ NASA/** — NASA-7 / NASA-9 · via `nasa7Key` / `nasa9Key`  
- **★ JANAF/** — 49 element tables linked onto compounds at runtime  
- **★ phase-diagrams/** — 13 oxide systems · refractory phase APIs  
- **★ minerals-thermodynamic/** — 13 assessment sets · phase-equilibrium models  
- **metal-data/** — ~665 alloy files · Metals module  
- **eutectic-data/** — NSRDS-NBS 61 · refractory cross-checks  
- **molten-salt-mixtures/** — NIST molten-salt mixture compositions  
- **heat-treatment/** — catalog APIs · scaffold folders  

### Numerized sources (kept)

- **yaws1999/** — OCR’d handbook · fed `compound-data` merge · kept as digitised source  
- **viscosity-gases/** — CRC / Huber digitised tables · fed compound transport merge · kept  
- **glass viscosity (Lakatos 1976)** — OCR pack · coefficients coded into Nest · pack kept  
- **nsrds21/** — digitised NSRDS-NBS 21 Arrhenius · python decomposition · kept  
- **stern-nsrds7/ · stern-nsrds30/** — digitised salt equilibria · kept as numerized NSRDS packs  

---

## 6. Runtime services

Full `compose.yml` stack as a **UML-style coloured-block diagram** (same visual language as `modules-uml.html`): stereotype headers, coloured borders, SVG arrows.

- **edge** (cyan) — nginx → `/` frontend · `/api` backend · `/source-extractor/` UI + API  
- **application** (green) — frontend → backend · source-extractor-ui → source-extractor  
- **tool** (amber) — python (OCR · merge · scripts; not nginx-routed)  
- **database** (purple) — postgres (CMS · auth)  
- **cache** (grey, dashed) — redis (in compose · unused by calc)  
- **storage** (teal) — `./shared/processed/` · `./tmp/reports/`

Solid arrows = used. Dashed = unused by calc. postgres is CMS/auth only — not the equation bank.

---

## 8. Principal modules — sense

Packages by role. Calculation families rest on the shared foundation.

| Role | Modules | Sense |
|------|---------|-------|
| **Properties** | Thermodynamics · Compounds · Metals | Gas/fluid properties, catalogue, alloy thermal properties |
| **Materials** | Refractory | Mix, packing, phase equilibrium, glass/slag viscosity |
| **Process** | Combustion · Thermal exchange · Recuperator | Fuel conversion, exchange, recuperator orchestration |
| **Fields** | Thermal distribution · Heat treatment | Transient conduction; heat-treatment APIs (scaffold) |
| **Product** | CMS · Auth · SSR shell | Pages, JWT admin, first HTML / SEO → postgres |
| **Foundation** | `common/thermal` · `shared/` | Resolver, equation methods, `shared/processed/`, RefKey |

---

## 9. Roadmap slides (exact existing assets — do not rewrite)

Same figures as [`docs/PROJECT_ROADMAP.md`](../../PROJECT_ROADMAP.md). Presentation embeds them unchanged:

| Slide | Source (do not edit for the deck) |
|-------|-----------------------------------|
| Phases | [`roadmap-phases.html`](./roadmap-phases.html) / `docs/images/roadmap-phases.png` |
| Modules | [`modules-uml.html`](./modules-uml.html) / `docs/images/modules-uml.png` |
| Target result | `docs/images/quench-fields-properties.png` |

---

## Slide order

Title → 1. Overview → 2. Detail → 2b. Interaction → 3. Books → 3b. Books data → 4b. Sites links → 5. Datasets → 6. Services → 8. Module sense → 9. Roadmap phases (exact) → 9b. Modules UML (exact) → 9c. Target result (exact)
