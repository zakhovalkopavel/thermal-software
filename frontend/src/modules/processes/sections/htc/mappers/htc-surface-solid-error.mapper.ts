/** User-facing refusal when the chosen surface is not solid at \(T_s\). */
export function htcSurfaceSolidError(
  meltingPoint_K: number | null | undefined,
  T_surface_K: number | null,
): string | null {
  if (meltingPoint_K == null || T_surface_K === null) return null;
  if (T_surface_K >= meltingPoint_K) return 'Surface is not solid at the surface temperature.';
  return null;
}
