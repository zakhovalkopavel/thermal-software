export const MATERIALS_SECTIONS = [
  {
    route: 'metals',
    label: 'Metals',
    description: 'Known metal grades → λ(T), ε(T)',
    step: 4,
  },
  {
    route: 'gases',
    label: 'Gases',
    description: 'Pure gases and mixtures → Cp, Cv, γ, μ, ν, ρ, λ, Pr',
    step: 5,
  },
  {
    route: 'other-materials',
    label: 'Other materials',
    description: 'Any compound from the catalogue (organic, inorganic, solid, liquid, gas) → identity and gas/liquid properties when available',
    step: 12,
  },
  {
    route: 'refractories',
    label: 'Refractories',
    description: 'Known refractory and insulation products → λ(T), ε(T)',
    step: 6,
  },
  {
    route: 'raw-materials',
    label: 'Raw materials',
    description: 'Library materials by category → composition, reference properties, λ_eff(T), Cp(T)',
    step: 7,
  },
  {
    route: 'glasses',
    label: 'Glasses',
    description: 'Glass oxide composition (wt% / mol%) → viscosity, fixed points, T(η)',
    step: 8,
  },
  {
    route: 'mineral-compositions',
    label: 'Mineral compositions',
    description: 'Mix of raw materials in size fractions → chemistry, granulometry, packing, water, shrinkage',
    step: 9,
  },
  {
    route: 'solutions',
    label: 'Aqueous solutions',
    description: 'One or more salts covered by a method or measured property → activity, boiling, transport',
    step: 14,
  },
] as const;
