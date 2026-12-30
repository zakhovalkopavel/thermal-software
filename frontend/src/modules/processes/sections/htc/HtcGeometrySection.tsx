import { MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { NumberFieldGrid } from '../../components/NumberFieldGrid';
import { HtcGeometrySketch } from './HtcGeometrySketch';
import { HtcWallFields } from './HtcWallFields';
import { toDimensionFieldSpecs } from './mappers/dimension-field-specs.mapper';
import { defaultHtcGeometryDims } from './mappers/htc-geometry-dims.mapper';
import { geometryTransferSide } from './mappers/geometry-transfer-side.mapper';
import { htcFormGeometryLabel } from './mappers/htc-form-geometry-label.mapper';
import { htcGeometryChoices } from './mappers/htc-geometry-choices.mapper';
import { htcObjectGeometry } from './mappers/htc-object-geometry.mapper';
import type { FlowGeometryInfo } from './types/flow-geometry-info.type';
import type { HtcDraft } from './types/htc-draft.type';
import type { TransferSide } from './types/transfer-side.type';

export function HtcGeometrySection({
  draft,
  geometries,
  onDraft,
}: {
  draft: HtcDraft;
  geometries: FlowGeometryInfo[];
  onDraft: (next: HtcDraft) => void;
}) {
  const object = htcObjectGeometry(draft);
  const choices = htcGeometryChoices(geometries, { ...draft, geometry: object.geometry });
  const geometry = geometries.find((item) => item.key === object.geometry);
  const dimensionFields = geometry ? toDimensionFieldSpecs(geometry) : [];
  const selectSide = (side: TransferSide | null) => {
    if (!side) return;
    const nextDraft = { ...draft, transferSide: side };
    const nextChoices = htcGeometryChoices(geometries, nextDraft);
    const keep = nextChoices.some((item) => item.key === object.geometry);
    const key = keep ? object.geometry : (nextChoices[0]?.key ?? object.geometry);
    onDraft({
      ...nextDraft,
      geometry: key,
      dims: defaultHtcGeometryDims(key, draft.dims),
    });
  };
  const selectGeometry = (key: string) =>
    onDraft({
      ...draft,
      geometry: key,
      dims: defaultHtcGeometryDims(key, draft.dims),
      transferSide: geometryTransferSide(geometries.find((item) => item.key === key) ?? key),
    });

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2">Transfer side and geometry</Typography>
      <ToggleButtonGroup exclusive size="small" value={draft.transferSide} onChange={(_, side: TransferSide | null) => selectSide(side)}>
        <ToggleButton value="internal">Internal</ToggleButton>
        <ToggleButton value="external">External</ToggleButton>
      </ToggleButtonGroup>
      <TextField
        select
        size="small"
        fullWidth
        label="Geometry"
        value={choices.some((item) => item.key === object.geometry) ? object.geometry : ''}
        onChange={(event) => selectGeometry(event.target.value)}
      >
        {choices.map((item) => (
          <MenuItem key={item.key} value={item.key}>
            {htcFormGeometryLabel(item)}
          </MenuItem>
        ))}
      </TextField>
      {geometry && (
        <Stack direction={{ xs: 'column', sm: 'row', md: 'column' }} spacing={2} alignItems={{ xs: 'center', sm: 'flex-start', md: 'center' }}>
          <HtcGeometrySketch geometry={object.geometry} />
          <Stack spacing={1} sx={{ flex: 1, minWidth: 0, width: '100%' }}>
            {dimensionFields.length === 0 && (
              <Typography variant="body2" color="text.secondary">
                This geometry needs no dimensions.
              </Typography>
            )}
            {dimensionFields.length > 0 && (
              <NumberFieldGrid
                fields={dimensionFields}
                values={draft.dims}
                onChange={(key, value) => onDraft({ ...draft, dims: { ...draft.dims, [key]: value } })}
              />
            )}
          </Stack>
        </Stack>
      )}
      <HtcWallFields
        geometry={object.geometry}
        wallCondition={draft.wallCondition}
        heatedWall={draft.heatedWall}
        onWall={(wallCondition) => onDraft({ ...draft, wallCondition })}
        onHeated={(heatedWall) => onDraft({ ...draft, heatedWall })}
      />
    </Stack>
  );
}
