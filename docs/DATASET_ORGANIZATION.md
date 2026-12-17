# Dataset organization

Status: rule for a new JSON dataset under `shared/processed/`.
Heat-treatment format ids stay in
[`HEAT_TREATMENT_DATA_SPEC.md`](./api/HEAT_TREATMENT_DATA_SPEC.md).
Printed author results used as tests stay in
[`AUTHOR_CHECKPOINT_TESTS.md`](./AUTHOR_CHECKPOINT_TESTS.md).

A new source is often written as one object per printed cell. The citation,
the page, the composition, the confidence, and the units are then copied onto
every cell. Most of the file is the same text. Group the values that the
source itself groups, and leave on each point only what changes there.

## Where a repeated value goes

Put a value on the smallest parent that is true for every child.

| The value is the same for | It belongs on |
|---|---|
| the whole file | the file: `format`, `id`, `content`, `properties`, `confidence`, `units`, and `basis` for the paper |
| every table that cites one work | `sources`, once; a table holds the source id |
| one printed table | the table: its id, its journal page, the source id, and conditions shared by the whole table |
| one composition, one system, or one species | that group, with the points or the coefficients inside it |
| one printed cell | the point: the state variable that changes, and the property |

A field that is copied onto every sibling moves up one level. A field that
changes inside a group stays on the child.

## How deep

The usual shape under the file is three levels: table, group, point.

```text
file
  sources[]
  tables[]
    mixtures[]          composition, species, or system
      points[]          temperature and the property
```

Stop there. Another object around a single flag, or around one pressure that
every point shares, is an extra level. The flag and the shared pressure sit
on the table.

Two or three columns that apply to every point of a table are named once on
the table. The point holds an array in that order. Magomedov Tables 2 and 3
print 20 MPa and 40 MPa for every temperature, so the table has
`pressuresMPa: [20, 40]` and a point has `thermalConductivity: [5.95e-1, 6.04e-1]`.

A coefficient table that is already one row per species stays flat. Wang ions
and Magomedov salts are that shape: the species is the row, and the
coefficients are its fields. Wrapping each coefficient in its own object
adds a level with nothing to group.

## What a point contains

A point contains the quantity that changes from cell to cell. In a
temperature table that is `temperatureK` and the property. Composition,
citation, page, confidence, and units are already on a parent.

A blank printed cell is omitted. A null kept only to preserve a rectangular
grid is a repeated empty value.

## Numbers

Store the number the unit and the formula use. Apply a printed scale when
the file is written.

| Printed | Stored |
|---|---|
| \(\lambda \times 10^{3} = 586\) | `thermalConductivity: 5.86e-1` in W/(m·K) |
| \(A \times 10^{7} = 16500\) | `a: 1.65e-3` in 1/wt% |
| \(A \times 10^{5} = 168\) | `a: 1.68e-3` in 1/wt% |

The unit string names the stored unit. A field whose name is the printed
scale, plus a note that says to divide, leaves the conversion on every reader.

## Citations and pages

The file `basis` is the paper the file comes from: `ref` is a `RefKey`, and
`pages` is that paper's span.

Works that paper cites, when several tables use them, are a `sources` list.
Each entry has an id and the cited work, once. A table holds the id. The
page of the cited work stays in that citation text.

`pages` on a table is the journal page of that table in the file's paper.
Magomedov is pages 48–54 on the file. Table 2 is page 49, Tables 3 and 4 are
page 50, and Table 5 is page 51.

When each row really comes from a different work, the source id stays on the
row. Laliberté–Cooper density and a mixed cooling-time table are that case.
A parent is added only when a real group shares the citation.

## Separate files

One file is one kind of content.

| Content | File |
|---|---|
| fitted coefficients | a coefficient file |
| measured cells | a measurement file |
| a printed calculated result used to test the formula | `checkpoints.json` beside that source, `content: checkpoints` |

A calculated column is not stored as a measurement. The checkpoint rule is
[`AUTHOR_CHECKPOINT_TESTS.md`](./AUTHOR_CHECKPOINT_TESTS.md).

## Example

One Magomedov cell was stored as its own row. The citation, the article
pages, the confidence, and the three mass percents were repeated at every
temperature and both pressures:

```json
{
  "table": "2",
  "confidence": "measured",
  "basis": {
    "ref": "Magomedov1998",
    "pages": "48-54",
    "citedAs": "[15]",
    "citedWork": "Abdullaev, Eldarov, Vakhabov, Zulfugarov, Izv. vuzov. Neft i gaz, 1992, no. 3-4, p. 61"
  },
  "components": [
    { "formula": "NaCl", "massPercent": 4 },
    { "formula": "MgCl2", "massPercent": 4 },
    { "formula": "CaCl2", "massPercent": 2 }
  ],
  "temperatureK": 293.15,
  "pressureMPa": 20,
  "thermalConductivity": 5.95e-1
}
```

The same cell in `shared/processed/solution/magomedov1998/measurements.json`
uses the parents. The file holds `basis` and `sources`. The table holds the
page, the source id, and the two pressures. The mixture holds the
composition. The point holds the temperature and both conductivities:

```json
{
  "id": "2",
  "pages": "49",
  "source": "15",
  "pressuresMPa": [20, 40],
  "mixtures": [
    {
      "components": [
        { "formula": "NaCl", "massPercent": 4 },
        { "formula": "MgCl2", "massPercent": 4 },
        { "formula": "CaCl2", "massPercent": 2 }
      ],
      "points": [
        { "temperatureK": 293.15, "thermalConductivity": [5.95e-1, 6.04e-1] }
      ]
    }
  ]
}
```

## Check before writing a new source

1. Read a point together with its parents. The parents plus the point state the full cell.
2. A string that would be identical on every sibling moves to the parent.
3. Count the levels from the file to the number. Past table, group, and point, the extra level has a group that actually differs.
4. The stored number is in the unit the file declares, with a printed scale already applied.
5. Coefficients, measurements, and test checkpoints are three files.
