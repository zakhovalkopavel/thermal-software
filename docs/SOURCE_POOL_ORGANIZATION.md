# Source pool organization

**Status:** Mandatory for new literature originals and for scripts that read them.  
**Related:** [`REPORTS_MANAGEMENT.md`](./REPORTS_MANAGEMENT.md), [`scripts/OCR_POLICY.md`](./scripts/OCR_POLICY.md), [`REFERENCES.md`](./REFERENCES.md).

Working copies of papers, books, patents, and scans live in the untracked pool
`tmp/sources/`. Tracked copies that the repository ships stay in `shared/sources/`.
OCR dumps, crops, and derived JSON sit beside the originals in the same group.
Generated reports stay in `tmp/reports/`.

Plans, `RefKey`s, and `shared/references/references.json` cite authors, title, and year.
Local filenames belong only in the untracked register `tmp/source_pool_register.md`.

## Directory layout

Topics are subjects, not publication series: an NSRDS volume goes to the subject
it covers. Similar sources share one group. Topic and group folder names are `kebab-case`.

```text
tmp/sources/<topic>/<group>/
  Title (Author1, Author2 Year).ext
  OCR/<source-id>/                 # page-ocr dumps: page-NNNN.txt + .ocr.json
  OCR-tesseract/<source-id>/       # optional orientation drafts
  OCR-compare/                     # optional engine bake-off
  not-used/                        # checked, not needed now
```

| Path | Role |
|---|---|
| `tmp/sources/<topic>/<group>/` | Literature originals for that similarity group |
| `…/OCR/<source-id>/` | Authoritative OCR dump for one source |
| `…/OCR-tesseract/<source-id>/` | Tesseract drafts for page maps and layout |
| `…/not-used/` | Checked sources that are not needed now, and duplicate copies |
| `tmp/sources/solutions/extracted/<source-id>/` | Derived solution JSON |
| `tmp/sources/physical-properties/yaws/extracted/` | Derived Yaws JSON |
| `tmp/sources/quenching/salt-cooling-curves/OCR-cooling-rates/<source-id>/` | Cooling-rate dumps |

`<source-id>` is a stable `kebab-case` slug such as `zemaitis-1986` or `nsrds-21`.
It stays independent of the literature filename.

### Used and unused sources

- The group root holds only sources that are used or selected for processing.
- Move a checked source that is not needed now to `not-used/` in the same group.
  Create the folder only when it is needed, and add no deeper subfolders.
- Record the reason in `tmp/source_pool_register.md`. When the source is needed
  again, move it back to the group root.
- OCR dumps stay in `OCR/<source-id>/` even when their original moves.
- `rejected/` is different: it holds files with wrong or faulty content.

### Current topics and groups

Put a new source in the matching group. Add a new `kebab-case` group when no
existing group fits, and record the file in `tmp/source_pool_register.md`. A single
general source that covers the whole topic may sit at the topic root.

| Topic | Groups |
|---|---|
| `chemical-kinetics/` | `salt-decomposition/`, `gas-phase-reactions/` |
| `physical-properties/` | `yaws/` (with `extracted/`), `NASA/`, `pubchem/`, `minerals/`; general property books at the topic root |
| `melts/` | `phase-diagrams/` (oxides and molten salts), `oxide-melt-assessments/`, `slag-viscosity/` |
| `metals/` | `bainite/`, `property-tables/` |
| `solutions/` | `transport-models/`, `phase-diagrams/` (water–salt), `aseyev/`, `electrolyte-thermodynamics/`, `solubility-handbooks/`, `laliberte-2009/`, `extracted/` |
| `quenching/` | `kobasko-heat-transfer/`, `intensive-quenching/`, `salt-cooling-curves/`, `oils-and-process/`, `rejected/` |
| `thermal-exchange/` | `boiling/`, `heat-transfer-handbooks/`, `regular-regime/` |

Create `physical-properties/perry/`, `melts/eutectics/`, or `thermodynamics/` when
the first source for it arrives.

`NASA/`, `pubchem/`, `property-tables/`, and the year-grouped `bainite/` keep their
current internal layout.

## Literature filenames

Name a paper, book, thesis, handbook crop, or page scan:

```text
Title (Author1, Author2, Author3 Year).ext
```

Rules:

1. Keep a readable title. Truncate a long title; drop publisher tails, download
   ids, `!` / `!!!` marks, and WeLib suffixes.
2. Put one space before `(`.
3. List at most the **first three** author family names, comma-separated, in
   publication order. Keep the original script of each name.
4. Put a space, then the four-digit year, then `)`. No comma before the year.
5. Keep the real extension (`.pdf`, `.djvu`, `.png`, `.tsv`, `.json`). Give a
   PDF that arrived without an extension the `.pdf` suffix.
6. Keep the original language of a title in Latin or Cyrillic script. For a source
   in Chinese, Japanese, or Korean, use the English title and romanized family names
   printed in the paper. File names contain no CJK characters.

Examples:

- `Slag Atlas (Allibert, Gaye 1995).pdf`
- `Kinetic data on gas phase unimolecular reactions (Benson, O'Neal 1970).pdf`
- `Thermal conductivity of highly mineralized water (Mohamad, Jawad, Grimaldo Guerrero 2022).pdf`
- `Основы теплопередачи (Михеев, Михеева 1977).pdf`
- `CaCl2-H2O diagram (Киргинцев, Трушникова, Лаврентьева 1972).png`

A multi-page scan appends the page token after the closing parenthesis:

- `Закалка стали в жидких средах под давлением (Кобаско 1980) 01.png`
- `Охлаждение в растворах солей (Петраш 1959) p46.png`

When a handbook crop is named after the figure, still use the same pattern with
a short descriptive title, as in the CaCl₂ diagram example above. Crops stored
under `handbook-crops/` keep the system filename already used by that pipeline,
such as `NaCl-H2O.png`.

## Patent filenames

Patents have no folder of their own. Put each one in the group of its subject, for
example `quenching/salt-cooling-curves/`.

A patent uses:

```text
patent_number_short_name.ext
```

The short name is a compact `snake_case` cue for the claim or subject.
Examples: `UA20154_NaCl.pdf`, `UA432_bischofite.pdf`, `SU1576578_heat_treatment.pdf`.
Use the printed patent number. Country prefix and digits stay together; the
short name follows one underscore.

## Files that keep their current names

These trees are machine datasets or established archives. Leave their internal
filenames as they are:

- `tmp/sources/physical-properties/NASA/` (`*.dat`, `*-format.txt`)
- `tmp/sources/physical-properties/pubchem/`
- `tmp/sources/metals/property-tables/` raw tables
- `tmp/sources/metals/bainite/` (grouped by year)
- Laliberté `.xls` compound files named by formula
- `hp633ver.dat`
- OCR dump files (`page-NNNN.txt`, `*.ocr.json`, `*.pdftotext.txt`)
- derived JSON under `extracted/`
- `shared/sources/` copies that already ship with a legacy name, such as
  `nbsnsrds21.pdf`, `nbsnsrds7.pdf`, `nbsnsrds30.pdf`

A working copy placed in `tmp/sources/` uses the literature or patent name above.
A path helper may still accept the shared legacy name first, then the tmp name.

Rename a literature file that still has a download name before a new script
points at it.

## Rules for scripts

1. Resolve each original from `tmp/sources/<topic>/<group>/<normalized name>`.
   Keep that mapping in the domain `paths.py` (or the equivalent path module).
2. Resolve the host pool `tmp/sources` and the container mount `/app/tmp/sources`.
3. Write OCR dumps to the same group as `OCR/<source-id>/`. Tesseract drafts go
   to `OCR-tesseract/<source-id>/`.
4. Quote Make variables and shell paths. Normalized names contain spaces,
   parentheses, and sometimes an apostrophe.
5. Point catalogs, Make targets, docs, tests, and page maps at the normalized
   path in the same change that adds or renames the source.
6. Prefer a tracked `shared/sources/` copy when one exists; otherwise read the
   tmp working copy.
7. Cite the literature in plans and references by authors, title, and year.
   Update `tmp/source_pool_register.md` with the local filename.

Follow [`scripts/OCR_POLICY.md`](./scripts/OCR_POLICY.md) for which OCR engine
produces dataset text.
