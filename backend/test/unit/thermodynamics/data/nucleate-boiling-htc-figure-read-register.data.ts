/**
 * Pool-boiling comparison of figure-read nucleate HTC.
 * `delta_W_m2K` is calculator h minus the figure-read experimental α.
 * Wall superheat is recovered as q / αэ from the printed q and the figure α.
 * These rows are not author checkpoints.
 */
export const NUCLEATE_BOILING_HTC_FIGURE_READ_REGISTER = {
  tolubinsky1980Fig58: {
    status: 'figure-read',
    note: 'Saturated-pool calculator at the printed p and q/αэ. The experiment is subcooled circulating boiling. Figure w″ is not the calculator W″ = 0.155 m/s.',
    auto: [
      { deltaT_subcool_K: 4.747, delta_W_m2K: -4217.988439451456 },
      { deltaT_subcool_K: 19.858, delta_W_m2K: 11951.599755676034 },
      { deltaT_subcool_K: 40.156, delta_W_m2K: 23548.74747648916 },
      { deltaT_subcool_K: 60.009, delta_W_m2K: 32732.46578353375 },
    ],
    tolubinsky: [
      { deltaT_subcool_K: 4.747, delta_W_m2K: -3219.7944737620855 },
      { deltaT_subcool_K: 19.858, delta_W_m2K: 15643.928156223832 },
      { deltaT_subcool_K: 40.156, delta_W_m2K: 29866.25321208174 },
      { deltaT_subcool_K: 60.009, delta_W_m2K: 41515.79538574933 },
    ],
  },
  tolubinsky1980Fig59: {
    status: 'figure-read',
    note: 'Same recovery at ΔTнед = 20 K and the figure pressure.',
    auto: [
      { pressure_MPa: 0.099, delta_W_m2K: 13068.429562165438 },
      { pressure_MPa: 0.2014, delta_W_m2K: 27707.248960182224 },
      { pressure_MPa: 0.3998, delta_W_m2K: 52902.45262139835 },
      { pressure_MPa: 0.5992, delta_W_m2K: 54025.94341977795 },
      { pressure_MPa: 0.7871, delta_W_m2K: 53458.366290726495 },
      { pressure_MPa: 1.0031, delta_W_m2K: 62003.45061007945 },
    ],
    tolubinsky: [
      { pressure_MPa: 0.099, delta_W_m2K: 18167.67768450902 },
      { pressure_MPa: 0.2014, delta_W_m2K: -19731.046813523077 },
      { pressure_MPa: 0.3998, delta_W_m2K: -29357.481092935373 },
      { pressure_MPa: 0.5992, delta_W_m2K: -34821.78199619933 },
      { pressure_MPa: 0.7871, delta_W_m2K: -38185.95275350304 },
      { pressure_MPa: 1.0031, delta_W_m2K: -39483.62824638109 },
    ],
  },
} as const;
