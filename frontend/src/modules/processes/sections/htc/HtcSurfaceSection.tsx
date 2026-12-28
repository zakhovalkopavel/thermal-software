import { MenuItem, Stack, TextField, Typography } from '@mui/material';
import { NumberField } from '@/shared/ui/calc';
import { NumberFieldGrid } from '../../components/NumberFieldGrid';
import { useMetalList, useRefractoryProducts } from '../../../materials';
import { BODY_SHAPES } from './constants/body-shapes.constants';
import { HTC_FIELDS } from './constants/htc-fields.constants';
import { HTC_REGIME } from './constants/htc-regime.constants';
import type { FlowGeometryInfo } from './types/flow-geometry-info.type';
import type { HtcDraft } from './types/htc-draft.type';
import type { PoolBoilingKey } from './types/pool-boiling-key.type';

export function HtcSurfaceSection({
  draft,
  geometry,
  onDraft,
}: {
  draft: HtcDraft;
  geometry: FlowGeometryInfo | undefined;
  onDraft: (next: HtcDraft) => void;
}) {
  const metals = useMetalList();
  const refractories = useRefractoryProducts();
  const gas = draft.fluidMode === 'named' || draft.fluidMode === 'mixture';
  const pool = draft.geometry === HTC_REGIME.nucleateGeometry;
  const film = (HTC_REGIME.filmGeometries as readonly string[]).includes(draft.geometry);
  const roughDim = Boolean(geometry?.optionalDims?.includes('e') || geometry?.requiredDims.includes('e'));
  const showMaterial = gas || film;
  const showPoolRoughness = pool;
  const showEnclosure = gas && draft.transferSide === 'external';
  if (!showMaterial && !showPoolRoughness && !roughDim && !showEnclosure) return null;
  const metalChoices = (metals.data ?? []).filter((item) => item.emissivityRange_K);
  const shape = BODY_SHAPES.find((item) => item.value === draft.enclosureGeometry) ?? BODY_SHAPES[0];
  const setPool = (key: PoolBoilingKey, value: number | null) =>
    onDraft({ ...draft, poolBoiling: { ...draft.poolBoiling, [key]: value } });

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2">Surface</Typography>
      {showMaterial && (
        <>
          <TextField
            select
            size="small"
            fullWidth
            label="Surface material"
            value={draft.surfaceMaterialKind && draft.surfaceMaterial ? `${draft.surfaceMaterialKind}:${draft.surfaceMaterial}` : ''}
            onChange={(event) => {
              const [kind, ...rest] = event.target.value.split(':');
              onDraft({
                ...draft,
                surfaceMaterialKind: kind === 'metal' || kind === 'refractory' ? kind : '',
                surfaceMaterial: rest.join(':'),
              });
            }}
          >
            <MenuItem value="">None</MenuItem>
            {metalChoices.map((item) => (
              <MenuItem key={`metal:${item.materialId}`} value={`metal:${item.materialId}`}>
                {item.name}
              </MenuItem>
            ))}
            {(refractories.data ?? []).map((item) => (
              <MenuItem key={`refractory:${item.materialId}`} value={`refractory:${item.materialId}`}>
                {item.name}
              </MenuItem>
            ))}
          </TextField>
          <NumberField
            label="Emissivity override"
            value={draft.emissivity}
            onChange={(emissivity) => onDraft({ ...draft, emissivity })}
            min={0}
            max={1}
            helperText="Optional scalar ε; omit to use the material at surface temperature"
          />
        </>
      )}
      {showPoolRoughness && (
        <NumberFieldGrid
          fields={HTC_FIELDS.poolBoiling.filter((field) => field.key === 'Ra_um' || field.key === 'Rp_um')}
          values={draft.poolBoiling}
          onChange={setPool}
        />
      )}
      {roughDim && (
        <Typography variant="body2" color="text.secondary">
          Sand-grain roughness e is entered with the geometry dimensions.
        </Typography>
      )}
      {showEnclosure && (
        <Stack spacing={1}>
          <Typography variant="body2">Gas enclosure for mean beam length</Typography>
          <TextField
            select
            size="small"
            fullWidth
            label="Enclosure shape"
            value={draft.enclosureGeometry}
            onChange={(event) => onDraft({ ...draft, enclosureGeometry: event.target.value })}
          >
            {BODY_SHAPES.map((item) => (
              <MenuItem key={item.value} value={item.value}>
                {item.label}
              </MenuItem>
            ))}
          </TextField>
          <NumberFieldGrid
            fields={shape.dims.map((dim) => ({ key: dim.key, label: dim.label, unit: 'm', min: 0, required: true }))}
            values={draft.enclosureDims}
            onChange={(key, value) => onDraft({ ...draft, enclosureDims: { ...draft.enclosureDims, [key]: value } })}
          />
          <NumberFieldGrid
            fields={[
              { key: 'V', label: 'Volume V', unit: 'm³', min: 0 },
              { key: 'S', label: 'Surface S', unit: 'm²', min: 0 },
            ]}
            values={{ V: draft.enclosureVolume_m3, S: draft.enclosureArea_m2 }}
            onChange={(key, value) =>
              onDraft(key === 'V' ? { ...draft, enclosureVolume_m3: value } : { ...draft, enclosureArea_m2: value })
            }
          />
        </Stack>
      )}
    </Stack>
  );
}
