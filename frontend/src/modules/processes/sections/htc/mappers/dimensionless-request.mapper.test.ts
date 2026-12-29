import { describe, expect, it } from 'vitest';
import { recordedResponse } from '../../../../../../tests/setup/recorded-response';
import { HTC_DEFAULTS } from '../constants/htc-defaults.constants';
import type { FlowGeometryInfo } from '../types/flow-geometry-info.type';
import { htcCalculationDraft } from './htc-calculation-draft.mapper';
import { htcCalculationGeometry } from './htc-calculation-geometry.mapper';
import { toDimensionlessInput } from './dimensionless-request.mapper';

const GEOMETRIES = recordedResponse<FlowGeometryInfo[]>('GET /thermodynamics/geometry/list');
const geometry = (key: string) => GEOMETRIES.find((item) => item.key === key)!;
const DRAFT = HTC_DEFAULTS.draft;

describe('htc › dimensionless-request', () => {
  it('maps the default flue-gas form', () => {
    expect(toDimensionlessInput(DRAFT, geometry('pipe_circular'))).toMatchInlineSnapshot(`
      {
        "T_fluid_K": 1200,
        "T_surface_K": 800,
        "compareAll": false,
        "composition": {
          "CO2": 0.12,
          "H2O": 0.1,
          "N2": 0.72,
          "O2": 0.06,
        },
        "dimensions": {
          "a": 0.05,
        },
        "fluid": "gas_mix",
        "geometry": "pipe_circular",
        "isHeating": false,
        "surface": {
          "surfaceMaterial": "aisi_304",
          "surfaceMaterialKind": "metal",
        },
        "transferSide": "internal",
        "w_m_s": 5,
      }
    `);
  });

  it('sends a selected comparison set and does not send part', () => {
    const input = toDimensionlessInput(
      { ...DRAFT, compareAll: false, compareKeys: ['gnielinski', 'dittus_boelter'] },
      geometry('pipe_circular'),
    );
    expect(input.compareKeys).toEqual(['gnielinski', 'dittus_boelter']);
    expect(input).not.toHaveProperty('part');
  });

  it('sends enclosure inputs for external gas radiation', () => {
    const plate = geometry('vertical_plate');
    const input = toDimensionlessInput(
      { ...DRAFT, geometry: plate.key, dims: { b: 0.4 }, transferSide: 'external' },
      plate,
    );
    expect(input.transferSide).toBe('external');
    expect(input.gasRadiation).toMatchObject({ bodyGeometry: 'cylinder', dimensions: { a: 0.05, b: 0.2 } });
  });

  it('sends a named fluid with the forced regime and preferred correlation', () => {
    const input = toDimensionlessInput(
      { ...DRAFT, fluidMode: 'named', fluid: 'N2', forceRegime: 'turbulent', preferredCorrelation: 'dittus_boelter', dims: { a: 0.05, L: 2 } },
      geometry('pipe_circular'),
    );
    expect(input).toMatchObject({ fluid: 'N2', forceRegime: 'turbulent', preferredCorrelation: 'dittus_boelter', dimensions: { a: 0.05, L: 2 } });
    expect(input).not.toHaveProperty('composition');
  });

  it('rejects a missing temperature, dimension or fluid', () => {
    expect(() => toDimensionlessInput({ ...DRAFT, values: { ...DRAFT.values, T_fluid_K: null } }, geometry('pipe_circular'))).toThrow(
      'Enter Fluid temperature.',
    );
    expect(() => toDimensionlessInput(DRAFT, geometry('pipe_annulus'))).toThrow('Enter dimension b  Outer diameter.');
    expect(() => toDimensionlessInput({ ...DRAFT, fluidMode: 'named', fluid: '' }, geometry('pipe_circular'))).toThrow('Select a fluid.');
    expect(() =>
      toDimensionlessInput(
        {
          ...DRAFT,
          fluidMode: 'fluidized',
          fluidizedFluid: 'named',
          fluid: 'air',
          geometry: 'fluidized_bed',
          dims: { a: null },
        },
        geometry('fluidized_bed'),
      ),
    ).toThrow('Enter particle diameter.');
  });

  it('sends a liquid catalogue compound with phase liquid', () => {
    const input = toDimensionlessInput(
      {
        ...DRAFT,
        fluidMode: 'liquid',
        liquidCompound: { source: 'compound', id: 'water', label: 'water' },
        values: { ...DRAFT.values, T_fluid_K: 300, T_surface_K: 320, w_m_s: 1 },
      },
      geometry('pipe_circular'),
    );
    expect(input).toMatchObject({
      compoundId: 'water',
      phase: 'liquid',
      geometry: 'pipe_circular',
      surface: { surfaceMaterial: 'aisi_304', surfaceMaterialKind: 'metal', surfaceFactorGamma: 1 },
      T_fluid_K: 300,
    });
    expect(input).not.toHaveProperty('fluid');
    expect(input).not.toHaveProperty('composition');
  });

  it('rejects liquid mode without a compound', () => {
    expect(() => toDimensionlessInput({ ...DRAFT, fluidMode: 'liquid', liquidCompound: null }, geometry('pipe_circular'))).toThrow(
      'Select a liquid.',
    );
  });

  it('maps condensation film overrides and requires wall temperature', () => {
    const plate = geometry('condensation_vertical_plate');
    expect(() =>
      toDimensionlessInput(
        {
          ...DRAFT,
          geometry: plate.key,
          dims: { b: 0.5 },
          fluidMode: 'liquid',
          liquidCompound: { source: 'compound', id: 'water', label: 'water' },
          values: { ...DRAFT.values, T_fluid_K: 373.15, T_surface_K: null, w_m_s: 0 },
        },
        plate,
      ),
    ).toThrow('Enter Wall temperature.');

    const input = toDimensionlessInput(
      {
        ...DRAFT,
        geometry: plate.key,
        dims: { b: 0.5 },
        fluidMode: 'liquid',
        liquidCompound: { source: 'compound', id: 'water', label: 'water' },
        values: { ...DRAFT.values, T_fluid_K: 373.15, T_surface_K: 363.15, w_m_s: 0 },
        condensation: { ...DRAFT.condensation, rho_l: 958, h_fg: 2.26e6 },
      },
      plate,
    );
    expect(input).toMatchObject({
      geometry: 'condensation_vertical_plate',
      compoundId: 'water',
      phase: 'liquid',
      T_fluid_K: 373.15,
      T_surface_K: 363.15,
      dimensions: { b: 0.5 },
      condensation: { rho_l: 958, h_fg: 2.26e6 },
    });
  });

  it('sends pool boiling when nucleate is named on an object geometry', () => {
    const plateDraft = {
      ...DRAFT,
      regime: 'nucleate' as const,
      geometry: 'vertical_plate',
      transferSide: 'external' as const,
      dims: { b: 0.4 },
      fluidMode: 'liquid' as const,
      liquidCompound: { source: 'compound' as const, id: 'water', label: 'water' },
      values: { ...DRAFT.values, T_fluid_K: 373.15, T_surface_K: 385, w_m_s: 0 },
    };
    const input = toDimensionlessInput(
      htcCalculationDraft(plateDraft),
      htcCalculationGeometry(plateDraft, geometry('vertical_plate'), GEOMETRIES),
    );
    expect(input).toMatchObject({
      geometry: 'pool_boiling',
      compoundId: 'water',
      phase: 'liquid',
      transferSide: 'external',
      T_surface_K: 385,
    });
    expect(input.dimensions).toBeUndefined();
  });

  it('maps pool-boiling overrides for water nucleate boiling', () => {
    const pool = geometry('pool_boiling');
    const input = toDimensionlessInput(
      {
        ...DRAFT,
        regime: 'nucleate',
        geometry: pool.key,
        dims: {},
        fluidMode: 'liquid',
        liquidCompound: { source: 'compound', id: 'water', label: 'water' },
        values: { ...DRAFT.values, T_fluid_K: 373.15, T_surface_K: 385, w_m_s: 0 },
        poolBoiling: { ...DRAFT.poolBoiling, Csf: 0.013, Rp_um: 1 },
        copperCylinder: true,
        preferredCorrelation: 'rohsenow',
      },
      pool,
    );
    expect(input).toMatchObject({
      geometry: 'pool_boiling',
      compoundId: 'water',
      phase: 'liquid',
      T_fluid_K: 373.15,
      T_surface_K: 385,
      preferredCorrelation: 'rohsenow',
      poolBoiling: { Csf: 0.013, Rp_um: 1, copperCylinder: true },
    });
  });

  it('maps film-boiling geometry dimensions and wall temperature', () => {
    const cylinder = geometry('film_boiling_horizontal_cylinder');
    expect(() =>
      toDimensionlessInput(
        {
          ...DRAFT,
          regime: 'film',
          geometry: cylinder.key,
          dims: { a: 0.01 },
          fluidMode: 'liquid',
          liquidCompound: { source: 'compound', id: 'water', label: 'water' },
          values: { ...DRAFT.values, T_fluid_K: 373.15, T_surface_K: null, w_m_s: 0 },
        },
        cylinder,
      ),
    ).toThrow('Enter Wall temperature.');

    const input = toDimensionlessInput(
      {
        ...DRAFT,
        regime: 'film',
        geometry: cylinder.key,
        dims: { a: 0.01 },
        fluidMode: 'liquid',
        liquidCompound: { source: 'compound', id: 'water', label: 'water' },
        values: { ...DRAFT.values, T_fluid_K: 373.15, T_surface_K: 500, w_m_s: 0 },
        filmBoiling: { ...DRAFT.filmBoiling, emissivity: 0.8 },
      },
      cylinder,
    );
    expect(input).toMatchObject({
      geometry: 'film_boiling_horizontal_cylinder',
      compoundId: 'water',
      dimensions: { a: 0.01 },
      filmBoiling: { emissivity: 0.8 },
    });
  });

  it('maps sphere and in-tube condensation, and requires in-tube G and x', () => {
    const sphere = geometry('condensation_sphere');
    const sphereInput = toDimensionlessInput(
      {
        ...DRAFT,
        regime: 'condensation',
        geometry: sphere.key,
        dims: { a: 0.02 },
        fluidMode: 'liquid',
        liquidCompound: { source: 'compound', id: 'water', label: 'water' },
        values: { ...DRAFT.values, T_fluid_K: 373.15, T_surface_K: 363.15, w_m_s: 0 },
      },
      sphere,
    );
    expect(sphereInput).toMatchObject({
      geometry: 'condensation_sphere',
      compoundId: 'water',
      dimensions: { a: 0.02 },
    });

    const tube = geometry('condensation_in_tube');
    expect(() =>
      toDimensionlessInput(
        {
          ...DRAFT,
          regime: 'condensation',
          geometry: tube.key,
          dims: { a: 0.01 },
          fluidMode: 'liquid',
          liquidCompound: { source: 'compound', id: 'water', label: 'water' },
          values: { ...DRAFT.values, T_fluid_K: 373.15, T_surface_K: 363.15, w_m_s: 0 },
          condensation: { ...DRAFT.condensation, G_kg_m2s: null, x: null },
        },
        tube,
      ),
    ).toThrow('Enter in-tube mass flux G and quality x.');

    const tubeInput = toDimensionlessInput(
      {
        ...DRAFT,
        regime: 'condensation',
        geometry: tube.key,
        dims: { a: 0.01 },
        fluidMode: 'liquid',
        liquidCompound: { source: 'compound', id: 'water', label: 'water' },
        values: { ...DRAFT.values, T_fluid_K: 373.15, T_surface_K: 363.15, w_m_s: 0 },
        condensation: { ...DRAFT.condensation, G_kg_m2s: 200, x: 0.5 },
      },
      tube,
    );
    expect(tubeInput).toMatchObject({
      geometry: 'condensation_in_tube',
      condensation: { G_kg_m2s: 200, x: 0.5 },
    });
  });

  it('maps wall fields, inclined cavity, and finned-tube eta_f', () => {
    const pipe = toDimensionlessInput(
      { ...DRAFT, wallCondition: 'uniform_q' },
      geometry('pipe_circular'),
    );
    expect(pipe).toMatchObject({ wallCondition: 'uniform_q' });

    const plates = geometry('parallel_plates');
    const plateInput = toDimensionlessInput(
      {
        ...DRAFT,
        geometry: plates.key,
        dims: { a: 0.2, b: 0.01 },
        heatedWall: 'one',
      },
      plates,
    );
    expect(plateInput).toMatchObject({ heatedWall: 'one', dimensions: { a: 0.2, b: 0.01 } });

    const cavity = geometry('inclined_cavity');
    const cavityInput = toDimensionlessInput(
      {
        ...DRAFT,
        geometry: cavity.key,
        dims: { a: 0.02, b: 0.2, angle_deg: 45 },
        values: { ...DRAFT.values, w_m_s: 0 },
      },
      cavity,
    );
    expect(cavityInput).toMatchObject({
      geometry: 'inclined_cavity',
      dimensions: { a: 0.02, b: 0.2, angle_deg: 45 },
    });

    const finned = geometry('condensation_finned_tube');
    expect(() =>
      toDimensionlessInput(
        {
          ...DRAFT,
          regime: 'condensation',
          geometry: finned.key,
          dims: { a: 0.01, e: 0.002, p: 0.004, c: 0.0004 },
          fluidMode: 'liquid',
          liquidCompound: { source: 'compound', id: 'water', label: 'water' },
          values: { ...DRAFT.values, T_fluid_K: 373.15, T_surface_K: 363.15, w_m_s: 0 },
        },
        finned,
      ),
    ).toThrow('Enter fin efficiency η_f or fin conductivity λ_f.');

    const finnedInput = toDimensionlessInput(
      {
        ...DRAFT,
        regime: 'condensation',
        geometry: finned.key,
        dims: { a: 0.01, e: 0.002, p: 0.004, c: 0.0004 },
        fluidMode: 'liquid',
        liquidCompound: { source: 'compound', id: 'water', label: 'water' },
        values: { ...DRAFT.values, T_fluid_K: 373.15, T_surface_K: 363.15, w_m_s: 0 },
        condensation: { ...DRAFT.condensation, eta_f: 0.9 },
      },
      finned,
    );
    expect(finnedInput).toMatchObject({
      geometry: 'condensation_finned_tube',
      condensation: { eta_f: 0.9 },
      dimensions: { a: 0.01, e: 0.002, p: 0.004, c: 0.0004 },
    });

    const computed = toDimensionlessInput(
      {
        ...DRAFT,
        regime: 'condensation',
        geometry: finned.key,
        dims: { a: 0.01, e: 0.002, p: 0.004, c: 0.0004 },
        fluidMode: 'liquid',
        liquidCompound: { source: 'compound', id: 'water', label: 'water' },
        values: { ...DRAFT.values, T_fluid_K: 373.15, T_surface_K: 363.15, w_m_s: 0 },
        condensation: { ...DRAFT.condensation, lambda_f: 400 },
      },
      finned,
    );
    expect(computed.condensation).toMatchObject({ lambda_f: 400 });
    expect(computed.condensation?.eta_f).toBeUndefined();
  });

  it('maps flow boiling and fluidized-bed inputs', () => {
    const flow = geometry('flow_boiling_in_tube');
    const flowInput = toDimensionlessInput(
      {
        ...DRAFT,
        geometry: flow.key,
        dims: { a: 0.01 },
        fluidMode: 'liquid',
        liquidCompound: { source: 'compound', id: 'water', label: 'water' },
        values: { ...DRAFT.values, T_fluid_K: 373.15, w_m_s: 0 },
      },
      flow,
    );
    expect(flowInput).toMatchObject({
      geometry: 'flow_boiling_in_tube',
      flowBoiling: { G_kg_m2s: 400, x: 0.3, q_W_m2: 50000, horizontal: true },
      condensation: { T_sat_K: 373.15 },
    });

    const bed = geometry('fluidized_bed');
    const bedInput = toDimensionlessInput(
      {
        ...DRAFT,
        geometry: bed.key,
        dims: { a: 0.001 },
        fluidMode: 'fluidized',
        fluidizedFluid: 'named',
        fluid: 'air',
        values: { ...DRAFT.values, T_fluid_K: 300, w_m_s: 0.2 },
      },
      bed,
    );
    expect(bedInput).toMatchObject({
      geometry: 'fluidized_bed',
      fluid: 'air',
      dimensions: { a: 0.001 },
      fluidizedBed: { particleCompoundId: 'quartz_(SiO2)', alpha_mf: 0.45 },
    });

    const liquidBed = toDimensionlessInput(
      {
        ...DRAFT,
        geometry: bed.key,
        dims: { a: 0.003 },
        fluidMode: 'fluidized',
        fluidizedFluid: 'liquid',
        liquidCompound: { source: 'compound', id: 'water', label: 'water' },
        values: { ...DRAFT.values, T_fluid_K: 293.15, w_m_s: 0.1 },
        fluidizedBed: { ...DRAFT.fluidizedBed, C_A: null },
      },
      bed,
    );
    expect(liquidBed).toMatchObject({
      geometry: 'fluidized_bed',
      compoundId: 'water',
      phase: 'liquid',
      fluidizedBed: { particleCompoundId: 'quartz_(SiO2)', alpha_mf: 0.45 },
    });

    const stale = { ...DRAFT.fluidizedBed, U_mf_m_s: 10 };
    const staleBed = toDimensionlessInput(
      { ...DRAFT, geometry: bed.key, dims: { a: 0.001 }, fluidMode: 'fluidized', fluidizedFluid: 'named', fluid: 'air', fluidizedBed: stale },
      bed,
    );
    expect(staleBed.fluidizedBed).toEqual({ particleCompoundId: 'quartz_(SiO2)', alpha_mf: 0.45 });
  });
});
