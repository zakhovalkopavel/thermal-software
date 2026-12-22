# Temporary Files and Reports (`./tmp/`)

## Rule

Temporary files belong in the project folder `./tmp`, never in the operating-system directory `/tmp`.
That includes generated reports, logs, screenshots, crops, scratch scripts, and other short-lived output.
Reports go in `./tmp/reports/`. Nothing in `./tmp/` is committed except `.gitkeep` and `.gitignore` files.

`./tmp` means the repository path, for example `/opt/thermal-software/tmp`. A container path is allowed
only when it is a mount of that same folder, such as `/app/reports` for `./tmp/reports/python`.
Host display sockets such as `/tmp/.X11-unix` are not project output and are not a place to write files.

The root `.gitignore` enforces this:

```gitignore
tmp/**
!tmp/**/
!tmp/**/.gitkeep
!tmp/**/.gitignore
```

`scripts/verify-migration-setup.sh` fails if any other file under `tmp/` is tracked.

## What Goes Where

A file belongs in `./tmp/` only if it can be deleted at any time without breaking anything. If code, a make target,
a test or a doc depends on it, it belongs somewhere else. Do not put that scratch file in `/tmp`:

| Content                                                       | Location                                     |
|---------------------------------------------------------------|----------------------------------------------|
| Generated output: logs, test/benchmark results, renders, overlays, review lists | `tmp/reports/<area>/`      |
| One-off scratch scripts, experiments, personal notes          | `tmp/` (any folder outside `tmp/reports/`)   |
| Code used by the application, make targets or tests           | `backend/src/`, `python/src/`, `scripts/`    |
| Specs, decisions, documentation                               | `docs/`                                      |
| Source documents the repository ships                         | `shared/sources/`                            |
| Local literature working copies, OCR dumps, and derived JSON  | `tmp/sources/<topic>/<group>/` ([`SOURCE_POOL_ORGANIZATION.md`](./SOURCE_POOL_ORGANIZATION.md)) |
| Curated data extracted from sources                           | `shared/processed/`                          |

`tmp/sources/` is local working storage for literature originals and OCR dumps. Scripts may resolve
those paths; tracked copies that the repository ships belong in `shared/sources/`. Layout and
filenames: [`SOURCE_POOL_ORGANIZATION.md`](./SOURCE_POOL_ORGANIZATION.md).

Docs may name a `tmp/` folder as an output location, but must not link to a specific file in `tmp/`: on a fresh
clone that file does not exist.

When a scratch file turns out to be needed, **move** it (do not copy) to its proper location and commit it there.

## Directory Structure

```
tmp/
├── reports/
│   ├── builds/            # .gitkeep tracked
│   ├── calculations/      # .gitkeep tracked
│   ├── migrations/        # .gitkeep tracked
│   ├── performance/       # .gitkeep tracked
│   ├── tests/             # .gitkeep tracked
│   └── python/            # .gitkeep tracked; mounted as /app/reports in the python container (compose.yml)
│       └── phase-diagrams/   # working files of the phase-diagram extraction
└── <anything else>/       # local scratch, never tracked
```

A folder that must exist on a fresh clone gets a `.gitkeep` (a plain `git add` works, the ignore rules allow it).
A `tmp/<folder>/.gitignore` may hold extra local rules but cannot un-ignore other files.

## Naming

- One subfolder per tool or area: `tmp/reports/<area>/`.
- Timestamped filenames for repeated runs: `<topic>-YYYYMMDD-HHMMSS.<ext>`.

```bash
npm run benchmark > tmp/reports/performance/benchmark-$(date +%Y%m%d-%H%M%S).json
npm test -- --json --outputFile=tmp/reports/tests/test-results-$(date +%Y%m%d).json
npm run typeorm migration:run > tmp/reports/migrations/migration-$(date +%Y%m%d).log 2>&1
```

## Cleanup

```bash
# Remove all generated reports, keep the folder skeleton
find tmp/reports -type f ! -name '.gitkeep' ! -name '.gitignore' -delete

# Remove reports older than 30 days
find tmp/reports -type f ! -name '.gitkeep' ! -name '.gitignore' -mtime +30 -delete
```

## CI/CD

Upload reports as build artifacts instead of committing them:

```yaml
- name: Upload test reports
  uses: actions/upload-artifact@v4
  with:
    name: test-reports
    path: tmp/reports/tests/
    retention-days: 30
```

---

**Created:** Feb 1, 2026
**Last Updated:** Dec 23, 2026
