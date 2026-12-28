/**
 * Gate: burn named fuels with air at several preheat temperatures.
 * Calls CombustionService stacks; writes a JSON report under tmp/reports/calculations/.
 *
 * Run (Docker):
 *   docker compose exec backend npx ts-node --transpile-only -P tsconfig.scripts.json \
 *     scripts/comparisons/flame-case-compare.ts
 */
import * as fs from 'fs';
import * as path from 'path';
import { STANDARD_CONDITIONS } from '../../src/common/thermal/constants';
import { GasPropertiesService } from '../../src/modules/thermodynamics/services/gas-properties.service';
import { CombustionEnthalpyService } from '../../src/modules/combustion/services/combustion-enthalpy.service';
import { DissociationEquilibriumService } from '../../src/modules/combustion/services/dissociation-equilibrium.service';
import { ProductEquilibriumService } from '../../src/modules/combustion/services/product-equilibrium.service';
import { FlameSolverService } from '../../src/modules/combustion/services/flame-solver.service';
import { FluidCombustionService } from '../../src/modules/combustion/services/fluid-combustion.service';
import { SolidCombustionService } from '../../src/modules/combustion/services/solid-combustion.service';
import { FuelPhase } from '../../src/modules/combustion/enums/fuel-phase.enum';
import { FuelId } from '../../src/modules/combustion/enums/fuel-id.enum';
import { GasFlows } from '../../src/modules/combustion/types';
import { SpeciesValues } from '../../src/modules/combustion/types/species-values.type';

type PathName = 'before' | 'now';

type Published = {
  tAir_K: number;
  tFlame_K: number;
  source: string;
  moleFractions?: Partial<Record<string, number>>;
};

type CaseDef = {
  id: string;
  group: string;
  label: string;
  published?: Published[];
  run: (stack: Stack, tAir_K: number) => CaseResult;
};

type CaseResult = {
  tFlame_K: number;
  moleFractions: SpeciesValues;
  extra?: Record<string, unknown>;
};

type Stack = {
  path: PathName;
  fluid: FluidCombustionService;
  solid: SolidCombustionService;
};

const POWER_W = 10_000;
const LAMBDA = 1;
const PRODUCT_KEYS = ['N2', 'O2', 'CO2', 'CO', 'H2O', 'H2', 'OH', 'H', 'O', 'SO2', 'CH4'];

const AIR_CASES: { id: string; tAir_K: number }[] = [
  { id: 'normal', tAir_K: STANDARD_CONDITIONS.TEMPERATURE_K },
  { id: '298K', tAir_K: STANDARD_CONDITIONS.THERMOCHEMICAL_REFERENCE_TEMPERATURE_K },
  { id: '300C', tAir_K: 300 + STANDARD_CONDITIONS.ZERO_CELSIUS_K },
  { id: '500C', tAir_K: 500 + STANDARD_CONDITIONS.ZERO_CELSIUS_K },
  { id: '800C', tAir_K: 800 + STANDARD_CONDITIONS.ZERO_CELSIUS_K },
  { id: '1000C', tAir_K: 1000 + STANDARD_CONDITIONS.ZERO_CELSIUS_K },
];

function frozenDissociation(): DissociationEquilibriumService {
  return {
    apply: (gas: GasFlows) => ({ ...gas }),
  } as unknown as DissociationEquilibriumService;
}

function buildStack(pathName: PathName): Stack {
  const gas = new GasPropertiesService();
  const enthalpy = new CombustionEnthalpyService(gas);
  const dissociation = pathName === 'now'
    ? new DissociationEquilibriumService(gas)
    : frozenDissociation();
  const solver = new FlameSolverService(
    enthalpy,
    new ProductEquilibriumService(gas, dissociation),
  );
  return {
    path: pathName,
    fluid: new FluidCombustionService(enthalpy, solver),
    solid: new SolidCombustionService(enthalpy, solver),
  };
}

function gasCase(fuelGas: Record<string, number>) {
  return (stack: Stack, tAir_K: number): CaseResult => {
    const r = stack.fluid.calculate({
      phase: FuelPhase.Gas,
      fuelGas,
      fPower_W: POWER_W,
      kExcessAir: LAMBDA,
      tAir_K,
    });
    return { tFlame_K: r.tFlame_K, moleFractions: r.combustion.products.moleFractions };
  };
}

function fmtY(y: SpeciesValues): string {
  return PRODUCT_KEYS
    .filter((k) => (y[k] ?? 0) > 5e-5)
    .map((k) => `${k}=${((y[k] ?? 0) * 100).toFixed(2)}%`)
    .join(' ');
}

function celsiusLabel(tAir_K: number): string {
  return `${(tAir_K - STANDARD_CONDITIONS.ZERO_CELSIUS_K).toFixed(2)} °C`;
}

const CASES: CaseDef[] = [
  {
    id: 'methane', group: 'pure-gas', label: 'Methane',
    published: [{
      tAir_K: 298.15, tFlame_K: 2226, source: 'Turns, An Introduction to Combustion, Table 2.1 (eq., 298 K, 1 atm)',
    }, {
      tAir_K: 298.15, tFlame_K: 2326, source: 'Complete-combustion CH4–air (no dissociation), ~2326 K',
    }],
    run: gasCase({ CH4: 1 }),
  },
  {
    id: 'hydrogen', group: 'pure-gas', label: 'Hydrogen',
    published: [{
      tAir_K: 298, tFlame_K: 2382, source: 'Glassman, Combustion, Table 1.5 (φ=1, 1 atm)',
      moleFractions: { H: 0.002, H2: 0.015, H2O: 0.323, N2: 0.644, O: 0.001, OH: 0.007, O2: 0.005 },
    }],
    run: gasCase({ H2: 1 }),
  },
  {
    id: 'acetylene', group: 'pure-gas', label: 'Acetylene',
    published: [{
      tAir_K: 298, tFlame_K: 2541, source: 'Glassman CEA table / common eq. Tad, stoichiometric air',
    }, {
      tAir_K: 298, tFlame_K: 2600, source: 'Glassman Table 1.2 approximate (peak near φ=1.3)',
    }],
    run: gasCase({ C2H2: 1 }),
  },
  {
    id: 'propane', group: 'pure-gas', label: 'Propane',
    published: [{
      tAir_K: 298, tFlame_K: 2267, source: 'Glassman, Combustion, Table 1.3 (φ=1, 1 atm)',
      moleFractions: {
        CO: 0.0125, CO2: 0.1027, H: 0.0004, H2: 0.0034, H2O: 0.1483,
        N2: 0.7208, O: 0.0003, OH: 0.0033, O2: 0.0059,
      },
    }],
    run: gasCase({ C3H8: 1 }),
  },
  {
    id: 'natural-gas', group: 'gas', label: 'Natural gas (CH4/C2H6/C3H8/N2)',
    published: [{ tAir_K: 298, tFlame_K: 2275, source: 'NPTEL fuel/furnace notes, natural gas Tad' }],
    run: gasCase({ CH4: 0.93, C2H6: 0.04, C3H8: 0.01, N2: 0.02 }),
  },
  {
    id: 'gas-mix', group: 'gas-mix', label: 'Coke-oven-like mix CH4/H2/CO/N2',
    run: gasCase({ CH4: 0.25, H2: 0.55, CO: 0.08, N2: 0.06, CO2: 0.03, C2H6: 0.03 }),
  },
  {
    id: 'map-pro', group: 'gas-mix', label: 'MAP-Pro preset',
    run: (stack, tAir_K) => {
      const r = stack.fluid.calculate({
        phase: FuelPhase.Gas, fuelId: FuelId.MapPro,
        fPower_W: POWER_W, kExcessAir: LAMBDA, tAir_K,
      });
      return { tFlame_K: r.tFlame_K, moleFractions: r.combustion.products.moleFractions };
    },
  },
  {
    id: 'water-gas', group: 'water-gas', label: 'Water gas (Ullmann CO/H2/CO2/N2)',
    run: gasCase({ CO: 0.40, H2: 0.50, CO2: 0.05, N2: 0.05 }),
  },
  {
    id: 'producer-wood', group: 'generator', label: 'Air-blown wood producer gas (FAO midpoint)',
    published: [{
      tAir_K: 298, tFlame_K: 1770,
      source: 'Kumararaja 2016, Hall & Overend PG: CO 16 H2 17 CH4 1 CO2 13 N2 49 H2O 4',
    }],
    run: gasCase({ N2: 0.52, CO: 0.195, CO2: 0.12, H2: 0.16, CH4: 0.025 }),
  },
  {
    id: 'producer-wood-wet', group: 'generator', label: 'Wet biomass producer gas (Hall & Overend)',
    published: [{ tAir_K: 298, tFlame_K: 1770, source: 'Kumararaja 2016 adiabatic Tad 1770 K' }],
    run: gasCase({ CO: 0.16, H2: 0.17, CH4: 0.01, CO2: 0.13, N2: 0.49, H2O: 0.04 }),
  },
  {
    id: 'producer-charcoal', group: 'generator', label: 'Charcoal producer gas (FAO midpoint)',
    run: gasCase({ N2: 0.60, CO: 0.30, CO2: 0.02, H2: 0.07, CH4: 0.01 }),
  },
  {
    id: 'producer-coal', group: 'generator', label: 'Coal producer gas (Ullmann)',
    published: [{ tAir_K: 298, tFlame_K: 1550, source: 'NPTEL producer-gas Tad 1550 K (generic)' }],
    run: gasCase({ CO2: 0.055, H2: 0.105, CO: 0.29, N2: 0.55 }),
  },
  {
    id: 'flue-residual', group: 'flue-gas', label: 'Incomplete flue gas with residual CO/H2',
    run: gasCase({ N2: 0.70, CO2: 0.12, H2O: 0.10, CO: 0.06, H2: 0.02 }),
  },
  {
    id: 'liquid-diesel', group: 'liquid', label: 'Diesel-like liquid C0.86 H0.135 S0.005, LHV 42.5 MJ/kg',
    published: [{ tAir_K: 298, tFlame_K: 2300, source: 'NPTEL fuel-oil Tad 2300 K (generic)' }],
    run: (stack, tAir_K) => {
      const r = stack.fluid.calculate({
        phase: FuelPhase.Liquid,
        fuel: {
          name: 'Diesel-like',
          elementalComp: { C: 0.86, H: 0.135, O: 0, N: 0, S: 0.005, ash: 0 },
          lhv_J_kg: 42_500_000,
        },
        fPower_W: POWER_W, kExcessAir: LAMBDA, tAir_K,
      });
      return { tFlame_K: r.tFlame_K, moleFractions: r.combustion.products.moleFractions };
    },
  },
  {
    id: 'solid-briquette', group: 'solid', label: 'Charcoal briquette preset (verified ΔHf)',
    run: (stack, tAir_K) => {
      const r = stack.solid.direct({
        fuelId: FuelId.CharcoalBriquette, fPower_W: POWER_W, kExcessAir: LAMBDA, tAir_K,
      });
      return { tFlame_K: r.tFlame_K, moleFractions: r.combustion.products.moleFractions };
    },
  },
  {
    id: 'solid-charcoal-lhv', group: 'solid', label: 'Charcoal analysis, LHV 30 MJ/kg',
    run: (stack, tAir_K) => {
      const r = stack.solid.direct({
        fuel: {
          name: 'Charcoal LHV 30 MJ/kg',
          elementalComp: { C: 0.85, H: 0.03, O: 0.10, N: 0.01, ash: 0.01 },
          lhv_J_kg: 30_000_000, specificHeat_J_kgK: 1100,
        },
        fPower_W: POWER_W, kExcessAir: LAMBDA, tAir_K,
      });
      return { tFlame_K: r.tFlame_K, moleFractions: r.combustion.products.moleFractions };
    },
  },
  {
    id: 'two-step-charcoal', group: 'generator', label: 'Mode 2 charcoal LHV 30 MJ/kg (generator + burnout)',
    run: (stack, tAir_K) => {
      const r = stack.solid.twoStep({
        fuel: {
          name: 'Charcoal LHV 30 MJ/kg',
          elementalComp: { C: 0.85, H: 0.03, O: 0.10, N: 0.01, ash: 0.01 },
          lhv_J_kg: 30_000_000, specificHeat_J_kgK: 1100,
        },
        fPower_W: POWER_W, kExcessAir: LAMBDA,
        tAirPrimary_K: tAir_K, tAirSecondary_K: tAir_K,
        generatorHeatLoss_W: 0, furnaceHeatLoss_W: 0,
      });
      return {
        tFlame_K: r.tFlame_K,
        moleFractions: r.burnout.products.moleFractions,
        extra: {
          tStep1_K: r.tStep1_K,
          generatorMoleFractions: r.generator.products.moleFractions,
        },
      };
    },
  },
];

function nearestPublished(c: CaseDef, tAir_K: number): Published | undefined {
  return c.published?.find((p) => Math.abs(p.tAir_K - tAir_K) < 1);
}

function main(): void {
  const stacks: Stack[] = [buildStack('before'), buildStack('now')];
  const rows: Record<string, unknown>[] = [];

  console.log('Flame case compare  λ=1  dry air  adiabatic  fPower=10 kW');
  console.log('before = WGS / complete split, dissociation frozen (pre-update default count)');
  console.log('now    = current solver with OH/H/O/CO/H2 dissociation\n');

  for (const c of CASES) {
    console.log(`\n=== ${c.group}  ${c.id}  ${c.label} ===`);
    for (const air of AIR_CASES) {
      const line: Record<string, unknown> = {
        caseId: c.id, group: c.group, air: air.id, tAir_K: air.tAir_K,
      };
      for (const stack of stacks) {
        try {
          const r = c.run(stack, air.tAir_K);
          line[stack.path] = r;
          const pub = nearestPublished(c, air.tAir_K);
          const dT = pub ? r.tFlame_K - pub.tFlame_K : undefined;
          console.log(
            `  ${air.id.padEnd(7)} T_air=${celsiusLabel(air.tAir_K).padEnd(10)} ` +
            `${stack.path.padEnd(6)} T_flame=${r.tFlame_K.toFixed(1)} K` +
            (dT !== undefined && stack.path === 'now' ? `  ΔT_pub=${dT.toFixed(1)} K` : ''),
          );
          console.log(`           ${fmtY(r.moleFractions)}`);
          if (r.extra?.generatorMoleFractions) {
            const gen = r.extra.generatorMoleFractions as SpeciesValues;
            console.log(
              `           generator T=${Number(r.extra.tStep1_K).toFixed(1)} K  ${fmtY(gen)}`,
            );
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          line[stack.path] = { error: message };
          console.log(`  ${air.id.padEnd(7)} ${stack.path.padEnd(6)} ERROR  ${message}`);
        }
      }
      const pub = nearestPublished(c, air.tAir_K);
      if (pub) {
        line.published = pub;
        console.log(`           published T=${pub.tFlame_K} K  ${pub.source}`);
        if (pub.moleFractions) console.log(`           published y  ${fmtY(pub.moleFractions)}`);
      }
      rows.push(line);
    }
  }

  const outDir = path.resolve(__dirname, '../../tmp/reports/calculations');
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, 'flame-case-compare.json');
  fs.writeFileSync(outFile, `${JSON.stringify({ lambda: LAMBDA, rows }, null, 2)}\n`);
  console.log(`\nWrote ${outFile}`);
}

main();
