import type { DimensionSpec } from '../types/dimension-spec.type';

/** Per-form dimension names that match the sketch letters. */
export const GEOMETRY_FORM_DIMENSIONS: Record<string, Record<string, DimensionSpec>> = {
  pipe_circular: {
    a: { label: 'a  Radius', unit: 'm', min: 0 },
    L: { label: 'L  Length', unit: 'm', min: 0 },
    e: { label: 'e  Roughness', unit: 'm', min: 0 },
  },
  pipe_annulus: {
    a: { label: 'a  Inner diameter', unit: 'm', min: 0 },
    b: { label: 'b  Outer diameter', unit: 'm', min: 0 },
    L: { label: 'L  Length', unit: 'm', min: 0 },
  },
  duct_square: {
    a: { label: 'a  Side', unit: 'm', min: 0 },
    L: { label: 'L  Length', unit: 'm', min: 0 },
  },
  duct_rectangular: {
    a: { label: 'a  Width', unit: 'm', min: 0 },
    b: { label: 'b  Height', unit: 'm', min: 0 },
    L: { label: 'L  Length', unit: 'm', min: 0 },
  },
  duct_triangular: {
    a: { label: 'a  Side', unit: 'm', min: 0 },
    L: { label: 'L  Length', unit: 'm', min: 0 },
    angle_deg: { label: '2φ  Apex angle', unit: '°' },
  },
  duct_triangular_scalene: {
    a: { label: 'a  Side', unit: 'm', min: 0 },
    b: { label: 'b  Side', unit: 'm', min: 0 },
    c: { label: 'c  Side', unit: 'm', min: 0 },
    L: { label: 'L  Length', unit: 'm', min: 0 },
  },
  duct_elliptical: {
    a: { label: 'a  Horizontal semi-axis', unit: 'm', min: 0 },
    b: { label: 'b  Vertical semi-axis', unit: 'm', min: 0 },
    L: { label: 'L  Length', unit: 'm', min: 0 },
  },
  duct_trapezoidal: {
    a: { label: 'a  Top width', unit: 'm', min: 0 },
    b: { label: 'b  Bottom width', unit: 'm', min: 0 },
    c: { label: 'c  Height', unit: 'm', min: 0 },
    L: { label: 'L  Length', unit: 'm', min: 0 },
  },
  parallel_plates: {
    a: { label: 'a  Plate width', unit: 'm', min: 0 },
    b: { label: 'b  Gap', unit: 'm', min: 0 },
    L: { label: 'L  Length', unit: 'm', min: 0 },
  },
  helical_coil: {
    D: { label: 'D  Tube diameter', unit: 'm', min: 0 },
    D_c: { label: 'D_c  Coil diameter', unit: 'm', min: 0 },
  },
  corrugated_pipe: {
    a: { label: 'a  Radius', unit: 'm', min: 0 },
  },
  ribbed_channel: {
    a: { label: 'a  Width', unit: 'm', min: 0 },
    b: { label: 'b  Height', unit: 'm', min: 0 },
    e: { label: 'e  Rib height', unit: 'm', min: 0 },
    p: { label: 'p  Rib pitch', unit: 'm', min: 0 },
  },
  flat_plate: {
    c: { label: 'c  Streamwise length', unit: 'm', min: 0 },
    a: { label: 'a  Width', unit: 'm', min: 0 },
  },
  flat_plate_rough: {
    c: { label: 'c  Streamwise length', unit: 'm', min: 0 },
  },
  tube_bank_inline: {
    a: { label: 'a  Tube diameter', unit: 'm', min: 0 },
    S_T: { label: 'S_T  Transverse pitch', unit: 'm', min: 0 },
    S_L: { label: 'S_L  Longitudinal pitch', unit: 'm', min: 0 },
    N_L: { label: 'N_L  Rows', min: 1 },
  },
  tube_bank_staggered: {
    a: { label: 'a  Tube diameter', unit: 'm', min: 0 },
    S_T: { label: 'S_T  Transverse pitch', unit: 'm', min: 0 },
    S_L: { label: 'S_L  Longitudinal pitch', unit: 'm', min: 0 },
    N_L: { label: 'N_L  Rows', min: 1 },
  },
  cone_crossflow: {
    a: { label: 'a  Base radius', unit: 'm', min: 0 },
  },
  elliptical_cylinder: {
    a: { label: 'a  Semi-axis', unit: 'm', min: 0 },
    b: { label: 'b  Semi-axis', unit: 'm', min: 0 },
  },
  vertical_plate: {
    b: { label: 'b  Height', unit: 'm', min: 0 },
    a: { label: 'a  Width', unit: 'm', min: 0 },
  },
  vertical_cylinder: {
    b: { label: 'b  Height', unit: 'm', min: 0 },
    a: { label: 'a  Radius', unit: 'm', min: 0 },
  },
  horizontal_cylinder: {
    a: { label: 'a  Radius', unit: 'm', min: 0 },
  },
  horizontal_plate_hot_up: {
    a: { label: 'a  Length', unit: 'm', min: 0 },
    b: { label: 'b  Width', unit: 'm', min: 0 },
  },
  horizontal_plate_hot_down: {
    a: { label: 'a  Length', unit: 'm', min: 0 },
    b: { label: 'b  Width', unit: 'm', min: 0 },
  },
  inclined_plate: {
    b: { label: 'b  Length', unit: 'm', min: 0 },
    angle_deg: { label: 'θ  Angle from vertical', unit: '°' },
  },
  sphere_natural: {
    a: { label: 'a  Radius', unit: 'm', min: 0 },
  },
  concentric_cylinders: {
    a: { label: 'a  Inner radius', unit: 'm', min: 0 },
    b: { label: 'b  Outer radius', unit: 'm', min: 0 },
  },
  concentric_spheres: {
    a: { label: 'a  Inner radius', unit: 'm', min: 0 },
    b: { label: 'b  Outer radius', unit: 'm', min: 0 },
  },
  horizontal_cavity: {
    a: { label: 'a  Height', unit: 'm', min: 0 },
    b: { label: 'b  Width', unit: 'm', min: 0 },
  },
  vertical_cavity: {
    a: { label: 'a  Width', unit: 'm', min: 0 },
    b: { label: 'b  Height', unit: 'm', min: 0 },
  },
  inclined_cavity: {
    a: { label: 'a  Gap', unit: 'm', min: 0 },
    b: { label: 'b  Length', unit: 'm', min: 0 },
    angle_deg: { label: 'θ  Angle from horizontal', unit: '°' },
  },
  packed_bed: {
    a: { label: 'a  Particle diameter', unit: 'm', min: 0 },
    epsilon: { label: 'ε  Void fraction', min: 0, max: 1 },
  },
  packed_bed_cylinder: {
    a: { label: 'a  Particle diameter', unit: 'm', min: 0 },
    epsilon: { label: 'ε  Void fraction', min: 0, max: 1 },
  },
  fluidized_bed: {
    a: { label: 'a  Particle diameter', unit: 'm', min: 0 },
  },
  rotating_disk: {
    a: { label: 'a  Radius', unit: 'm', min: 0 },
    omega: { label: 'ω  Angular velocity', unit: 'rad/s', min: 0 },
  },
  rotating_cylinder: {
    a: { label: 'a  Radius', unit: 'm', min: 0 },
    omega: { label: 'ω  Angular velocity', unit: 'rad/s', min: 0 },
  },
  impinging_jet_single: {
    d_jet: { label: 'd_jet  Nozzle diameter', unit: 'm', min: 0 },
    H: { label: 'H  Jet spacing', unit: 'm', min: 0 },
    r: { label: 'r  Radial distance', unit: 'm', min: 0 },
  },
  impinging_jet_array: {
    d_jet: { label: 'd_jet  Nozzle diameter', unit: 'm', min: 0 },
    H: { label: 'H  Jet spacing', unit: 'm', min: 0 },
    f_jet: { label: 'f_jet  Jet area fraction', min: 0, max: 1 },
  },
};
