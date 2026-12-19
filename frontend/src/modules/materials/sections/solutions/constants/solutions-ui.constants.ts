export const SOLUTIONS_UI = {
  defaultTemperature_C: 25,
  defaultPressure_atm: 1,
  defaultMassPercent: 10,
  maxSalts: 6,
  massPercentUnit: 'wt%',
  saltPickerHint:
    'The picker lists salts covered by a solution method or a measured property.',
  solubilityDisclaimer:
    'Solubility range and precipitation are not checked. Results assume a homogeneous aqueous solution at the entered composition.',
} as const;
