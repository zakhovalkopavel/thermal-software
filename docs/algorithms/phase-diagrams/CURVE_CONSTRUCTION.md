# Binary curve construction

A binary curve is built from the drawn stroke, not from a fixed composition grid.

## Steps

1. Trace the stroke. A seed or waypoint that misses the stroke by at most 16 px is moved onto the nearest ink first, so the path is not pulled off the curve to visit that mark. A mark already on ink stays there. A mark-to-mark run that walks backward is a detour onto another stroke, and that run is traced again inside a corridor around the marks. Isolated centre spikes are pulled back onto the local chord, and the centre is smoothed so raster jitter is not treated as curve shape.
2. Mark the fixed anchors: the drawn ends, and every inflection and corner found on the stroke. A corner is a heading change of at least 48° over a short span. An inflection is a persistent change of curvature sign. A turn where the stroke reverses in composition is also an anchor.
3. Fit each span between two consecutive anchors. Try degree 1, then 2, and so on up to 8. If a degree misses the 2.5 px tolerance, the fit is reweighted so the largest stroke gap shrinks. Keep the lowest degree that then stays within 2.5 px. An explicit polynomial is preferred when it meets that tolerance.
4. If the span is single-valued, the fit is an explicit polynomial in composition, or in temperature when the stroke is steep. If one independent value has two dependent values, or no explicit fit stays within the tolerance, the span is a parametric polynomial in both coordinates.
5. Store the anchors and the fits. Intermediate stroke pixels are not stored.

A span between two anchors is not split again automatically.

A branch end stays on the drawn stroke. A printed label that lies off that stroke is recorded on the invariant, and it is not added as a curve anchor. When the stroke first walks the temperature axis, the start is the crossing where the curve leaves the axis. A straight hydrate span uses the drawn junction pixels.

## Hand tracing

Clicked points are the anchors. Each span between two consecutive clicks is fitted by a quadratic, or by a cubic with no interior corner or inflection. Those clicks stay stored because the tracing assigned them.

## Review

The review canvas draws the evaluated fits. Handles and delete use the stored anchors only.
Confirm writes those anchors and fits into `systems/<system>.json`. A branch with no fits cannot be confirmed.
A click on a freezing section selects the whole connected freezing curve. Anchors within 4 px share one coordinate, and that junction is one point.
Moving an anchor keeps the previous stroke of each span that meets it: that stroke is shifted so the moved end follows the drop, then the span is fitted again. Spans whose anchors did not move stay as they were.
Add point on a selected curve finds the two nearest anchors. If the click lies between them, that span becomes two spans through the new anchor. If the click is on the same side of both anchors, the curve continues from the nearer anchor to the new point. Each new span is traced again on the printed stroke and fitted to that stroke. A click within 16 px of the printed stroke is moved onto it.
Deleting an anchor joins its two neighbours with one span. That span is traced again on the printed stroke and fitted to that stroke. The other spans stay.

Config: `"curveFit": true`. Aqueous configs with `"axisPointers": true` use this construction unless `curveFit` is set false. Melt configs keep the composition grid until `curveFit` is set.

Implementation: `snap_trace_mark`, `extract_curve_points`, `trim_axis_run`, `construct_curve`, `construct_manual_curve`, `fit_curve_segment`, `find_critical_points`.
