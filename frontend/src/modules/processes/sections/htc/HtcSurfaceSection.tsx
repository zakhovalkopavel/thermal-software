import { MenuItem, Stack, TextField, Typography } from '@mui/material';
import { NumberField } from '@/shared/ui/calc';
import { NumberFieldGrid } from '../../components/NumberFieldGrid';
import { useMetalList, useRefractoryProducts } from '../../../materials';
import { BODY_SHAPES } from './constants/body-shapes.constants';
import { HTC_FIELDS } from './constants/htc-fields.constants';
import { HTC_SURFACE_LABELS } from './constants/htc-surface-labels.constants';
import { HTC_UI } from './constants/htc-ui.constants';
import { htcDenseRefractories } from './mappers/htc-dense-refractories.mapper';
import { htcUsesLiquid } from './mappers/htc-uses-liquid.mapper';
import { htcUsesNamedGas } from './mappers/htc-uses-named-gas.mapper';
import type { FlowGeometryInfo } from './types/flow-geometry-info.type';
import type { HtcDraft } from './types/htc-draft.type';
import type { HtcUnits } from './types/htc-units.type';
import type { PoolBoilingKey } from './types/pool-boiling-key.type';
import { htcTemperatureToKelvin } from './mappers/htc-temperature-to-kelvin.mapper';
import { kelvinToHtcTemperature } from './mappers/kelvin-to-htc-temperature.mapper';

export function HtcSurfaceSection({
  draft,
  geometry,
  units,
  onDraft,
}: {
  draft: HtcDraft;
  geometry: FlowGeometryInfo | undefined;
  units: HtcUnits;
  onDraft: (next: HtcDraft) => void;
}) {
  const metals = useMetalList();
  const refractories = useRefractoryProducts();
  const gas = htcUsesNamedGas(draft) || draft.fluidMode === 'mixture';
  const liquid = htcUsesLiquid(draft);
  const pool = draft.regime === 'nucleate' && draft.fluidMode !== 'solution';
  const film = draft.regime === 'film';
  const roughDim = Boolean(geometry?.optionalDims?.includes('e') || geometry?.requiredDims.includes('e'));
  const showMaterial = gas || film || liquid || pool;
  const showCarbajoGamma = liquid || pool || film;
  const showPoolRoughness = pool;
  const showEnclosure = gas && draft.transferSide === 'external';
  if (!showMaterial && !showPoolRoughness && !roughDim && !showEnclosure) return null;
  const metalChoices = (metals.data ?? []).filter((item) => item.emissivityRange_K);
  const refractoryChoices = htcDenseRefractories(refractories.data ?? []);
  const selectedSurface =
    draft.surfaceMaterialKind && draft.surfaceMaterial ? `${draft.surfaceMaterialKind}:${draft.surfaceMaterial}` : '';
  const surfaceListed =
    selectedSurface === ''
    || metalChoices.some((item) => `metal:${item.materialId}` === selectedSurface)
    || refractoryChoices.some((item) => `refractory:${item.materialId}` === selectedSurface);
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
            value={surfaceListed ? selectedSurface : ''}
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
                {HTC_SURFACE_LABELS[item.materialId] ?? item.name}
              </MenuItem>
            ))}
            {refractoryChoices.map((item) => (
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
      {showCarbajoGamma && (
        <NumberField
          label="Carbajo surface factor γ"
          value={draft.surfaceFactorGamma}
          onChange={(surfaceFactorGamma) => onDraft({ ...draft, surfaceFactorGamma })}
          min={HTC_UI.carbajoGammaMin}
          helperText="1 for a smooth fully wetted wall; Carbajo recommends 1 to 10"
        />
      )}
      {liquid && (
        <>
          <NumberField
            label="Initial temperature Tₒ"
            value={draft.T_initial_K === null ? null : kelvinToHtcTemperature(draft.T_initial_K, units.temperature)}
            onChange={(value) => onDraft({
              ...draft,
              T_initial_K: value === null ? null : htcTemperatureToKelvin(value, units.temperature),
            })}
            min={units.temperature === 'C' ? undefined : 1}
            unit={units.temperature === 'C' ? '°C' : 'K'}
            helperText="Optional. Kobasko T_I uses this start temperature with part λ and R"
          />
          <NumberField
            label="Part radius R"
            value={draft.partRadius_m}
            onChange={(partRadius_m) => onDraft({ ...draft, partRadius_m })}
            min={0}
            unit="m"
            helperText="Optional. Cylinder and sphere use geometry a when this is empty"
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
