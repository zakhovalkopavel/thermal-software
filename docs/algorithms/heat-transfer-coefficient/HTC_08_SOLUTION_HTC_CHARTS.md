# Heat Transfer Coefficient: solution charts

> **Role:** HTC charts for an aqueous salt solution on the Processes HTC
> calculator. Code: `SolutionHtcSweepService`, `SolutionHtcResults`.
> Endpoint: `POST /solutions/htc/sweep`.
>
> Pool-boiling methods stay in
> [`HTC_03_NUCLEATE_BOILING.md`](HTC_03_NUCLEATE_BOILING.md) and
> [`HTC_03_ELECTROLYTE_POOL_BOILING.md`](HTC_03_ELECTROLYTE_POOL_BOILING.md).
> Liquid HTC over T stays in
> [`HTC_07_BOILING_CURVE.md`](HTC_07_BOILING_CURVE.md).

The liquid boiling-curve endpoint refuses a salt solution. Solution charts
therefore come from the solution HTC sweep.

## Charts

After Calculate, Solution mode draws two graphics. Each HTC axis opens
linear.

| Chart | Axis held fixed | Axis varied |
|---|---|---|
| HTC versus concentration | bath temperature and wall temperature | salt mass fraction |
| HTC versus bath temperature | mass fraction and wall temperature | bath temperature, kept below the wall |

The sweep request accepts the same `surface`, \(T_\mathrm{o}\) and \(R\) as
`POST /solutions/htc`.

Solution HTC over T against wall temperature is left for a later update.
`POST /htc/sweep` still accepts `axis: surfaceTemperature` for that later
work. On that axis each point uses convection at or below the solution
boiling point and nucleate \(\alpha\) above it. A wall above Kobasko
\(T_\mathrm{I}\) is refused. Film boiling is not offered for solutions.

## Tests

- `solution-htc-sweep.service.spec.ts`: bath-temperature and concentration
  sweeps; wall-temperature sweep with convection, nucleate, and a refused
  point past the ceiling; sweep accepts `surface`, \(T_\mathrm{o}\) and \(R\).
- `SolutionHtcResults` shows the concentration and bath-temperature charts
  after Calculate.
