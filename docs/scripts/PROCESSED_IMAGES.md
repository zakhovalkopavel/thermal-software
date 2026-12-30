# Images of `shared/processed`

The app shows scans and overlays of published figures. They are stored beside
their datasets and are ignored by git (`shared/.gitignore`). One script moves
them between machines: `scripts/processed-images.sh`.

## Where the images are

| Folder in `shared/processed/` | Content | Written by |
|---|---|---|
| `phase-diagrams/overlays/`, `aqueous-phase-diagrams/overlays/` | Scan with the read curves drawn on it | Confirm, `promote` |
| `phase-diagrams/pages/`, `aqueous-phase-diagrams/pages/` | Clean page scan of every diagram on the review screens, drafts included | Confirm, `promote`, `make images-collect` |
| `heat-transfer/<source-id>/pages/` | Page image of confirmed figure reads | Confirm on the Figures screen |

The viewer uses the working render in `tmp/` when there is one, and the stored
page otherwise. The `*.config.json` files beside the heat-transfer pages are
data and stay in git.

## Pack

```bash
make images-pack
```

First runs `make images-collect` (Docker): it stores the page scan of every
diagram the mineral and water–salt screens list, and names any diagram without
one. Then it writes `tmp/processed-images/processed-images-<UTC time>.tar.gz` with every
PNG, JPEG, WebP, and TIFF file under `shared/processed/`. Older archives are
kept.

`overlays/` holds confirmed or promoted systems only. A draft has its page scan
but no overlay there. The draft itself (`candidates/<system>.json`) is a working
file in `tmp/`: it is not in git and not in the archive, so another machine does
not list drafts until those files are copied too.

## Restore

Upload the archive anywhere under the project `tmp/` folder, then:

```bash
make images-restore
# or a chosen archive
make images-restore ARCHIVE=tmp/upload/processed-images-20261229-191500.tar.gz
```

- Without `ARCHIVE`, the newest archive is used, by the time in its file name.
  Keep the name when uploading.
- An image with the same path is replaced. An image that is not in the archive
  stays. No other file is changed.
- An incomplete archive, or one that holds anything other than images of
  `shared/processed/`, is refused before any image is replaced.

The restore script needs only `bash` and GNU `tar` and `find`, not Docker. It writes to
`shared/processed/` of the project folder. `compose.production.yml` uses the
`shared_data` volume for `/app/shared`, so that stack does not see this folder
by itself.
