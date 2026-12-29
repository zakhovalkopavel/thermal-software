import { MenuItem, Stack, TextField, Typography } from '@mui/material';
import { NumberField } from '@/shared/ui/calc';
import { CompoundAutocomplete } from '../../../materials';
import type { CompoundSelection } from '../../../materials';
import { useCompoundSolidBounds } from '../../../materials/hooks/useCompoundSolidBounds';
import { HTC_FIELDS } from './constants/htc-fields.constants';
import { HTC_PARTICLE_DIAMETER } from './constants/htc-particle-diameter.constants';
import { HTC_PARTICLE_MATERIALS } from './constants/htc-particle-materials.constants';
import { HtcNumberFieldGrid } from './HtcNumberFieldGrid';
import { htcParticleDiameterM } from './mappers/htc-particle-diameter-m.mapper';
import { htcParticleDiameterUm } from './mappers/htc-particle-diameter-um.mapper';
import { htcSolidCoversTemperature } from './mappers/htc-solid-covers-temperature.mapper';
import type { FluidizedBedKey } from './types/fluidized-bed-key.type';
import type { HtcDraft } from './types/htc-draft.type';
import type { HtcUnits } from './types/htc-units.type';

export function HtcParticleSection({
  draft,
  units,
  onDraft,
  onFluidized,
}: {
  draft: HtcDraft;
  units: HtcUnits;
  onDraft: (next: HtcDraft) => void;
  onFluidized: (key: FluidizedBedKey, value: number | null) => void;
}) {
  const T_K = draft.values.T_fluid_K;
  const selectedId = draft.particleCompound?.id ?? '';
  const preset = HTC_PARTICLE_MATERIALS.items.find((item) => item.id === selectedId);
  const choice = draft.particleOther
    ? HTC_PARTICLE_MATERIALS.otherId
    : (preset?.id ?? HTC_PARTICLE_MATERIALS.defaultId);
  const sic = useCompoundSolidBounds(HTC_PARTICLE_MATERIALS.items[0].id);
  const alumina = useCompoundSolidBounds(HTC_PARTICLE_MATERIALS.items[1].id);
  const quartz = useCompoundSolidBounds(HTC_PARTICLE_MATERIALS.items[2].id);
  const boundsById = {
    [HTC_PARTICLE_MATERIALS.items[0].id]: sic.data,
    [HTC_PARTICLE_MATERIALS.items[1].id]: alumina.data,
    [HTC_PARTICLE_MATERIALS.items[2].id]: quartz.data,
  };
  const visible = HTC_PARTICLE_MATERIALS.items.filter((item) =>
    item.id === selectedId || htcSolidCoversTemperature(boundsById[item.id], T_K),
  );
  const setParticle = (
    selection: Extract<CompoundSelection, { source: 'compound' }> | null,
    particleOther = draft.particleOther,
  ) => onDraft({ ...draft, particleCompound: selection, particleOther });

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2">Particles</Typography>
      <NumberField
        label={HTC_PARTICLE_DIAMETER.label}
        unit={HTC_PARTICLE_DIAMETER.unit}
        value={htcParticleDiameterUm(draft.dims.a ?? null)}
        onChange={(value) => onDraft({ ...draft, dims: { ...draft.dims, a: htcParticleDiameterM(value) } })}
        min={HTC_PARTICLE_DIAMETER.min}
        required={HTC_PARTICLE_DIAMETER.required}
        helperText={HTC_PARTICLE_DIAMETER.helperText}
      />
      <TextField
        select
        size="small"
        fullWidth
        label="Particle material"
        value={choice}
        onChange={(event) => {
          const next = HTC_PARTICLE_MATERIALS.items.find((item) => item.id === event.target.value);
          if (next) setParticle(next.selection, false);
          else setParticle(null, true);
        }}
      >
        {visible.map((item) => (
          <MenuItem key={item.id} value={item.id}>
            {item.label}
          </MenuItem>
        ))}
        <MenuItem value={HTC_PARTICLE_MATERIALS.otherId}>Other solid</MenuItem>
      </TextField>
      {choice === HTC_PARTICLE_MATERIALS.otherId && (
        <CompoundAutocomplete
          label="Solid"
          value={draft.particleCompound}
          includeRegistry={false}
          gasesOnly={false}
          solidsOnly
          onChange={(selection: CompoundSelection | null) =>
            setParticle(selection?.source === 'compound' ? selection : null, true)
          }
        />
      )}
      <HtcNumberFieldGrid
        fields={HTC_FIELDS.fluidizedBed}
        values={draft.fluidizedBed}
        onChange={onFluidized}
        units={units}
      />
    </Stack>
  );
}
