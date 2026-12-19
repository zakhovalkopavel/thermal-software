# Binary curve construction

A binary curve is built from the drawn stroke, not from a fixed composition grid.

## Steps

1. Trace the stroke. A seed or waypoint that misses the stroke by at most 16 px is moved onto the nearest ink first, so the path is not pulled off the curve to visit that mark. A mark already on ink stays there. A mark-to-mark run that walks backward is a detour onto another stroke, and that run is traced again inside a corridor around the marks. Peaks on the average centre line are filtered, isolated centre spikes are pulled back onto the local chord, and the centre is smoothed so raster jitter is not treated as curve shape.
2. Mark the fixed anchors: the drawn ends, and every inflection and corner found on the stroke. A corner is a heading change of at least 48° over a short span. An inflection is a persistent change of curvature sign. A turn where the stroke reverses in composition is also an anchor.
3. Fit each span between two consecutive anchors. Keep degree 1 only when the line stays on the printed stroke. Otherwise keep degree 2 when that quadratic stays within one line thickness of the printed edge. If the printed curve turns several times and the quadratic is farther out, try degree 3, then degree 4. The edge offset is how far the fit leaves the printed ink beyond the average centre line's own miss. The fit is not reweighted to chase the average centre line. An explicit polynomial is preferred when it meets the same edge offset.
4. If the span is single-valued, the fit is an explicit polynomial in composition, or in temperature when the stroke is steep. If one independent value has two dependent values, or no explicit fit stays within the tolerance, the span is a parametric polynomial in both coordinates.
5. Store the anchors and the fits. Intermediate stroke pixels are not stored.

If the chosen fit still leaves the printed stroke by more than two line thicknesses beyond the average centre line, the span is split at that outside point and each piece is fitted again. Degree 4 is the highest automatic degree, and it is used only after several turns.

A branch end stays on the drawn stroke. A printed label that lies off that stroke is recorded on the invariant, and it is not added as a curve anchor. When the stroke first walks the temperature axis, the start is the crossing where the curve leaves the axis. A straight hydrate span uses the drawn junction pixels.

On a water-salt diagram whose plot edge is 100% H2O, the freezing start is that axis at 0 °C and the boiling start is that axis at 100 °C. A composition offset that leaves the edge away from 100% H2O keeps the digitized end. Those temperatures follow the repaired tick scale. A reviewer can move a tick onto the printed row; stored points keep their pixels and take the new temperatures.

## Hand tracing

Clicked points are the anchors. Each span between two consecutive clicks is fitted by a quadratic, or by a cubic with no interior corner or inflection. Those clicks stay stored because the tracing assigned them.

## Review

The review canvas draws the evaluated fits. Handles and delete use the stored anchors only. A selected anchor shows its temperature on the canvas, and the side panel shows that anchor id, temperature, and composition.
Confirm writes those anchors and fits into `systems/<system>.json`. A branch with no fits cannot be confirmed.
A click on a freezing section selects the whole connected freezing curve. A section ends on the same point where the next section starts. That junction and its invariant are one point. Anchors within 4 px share one coordinate.
Moving an anchor traces each span that meets it again on the printed stroke and fits that stroke. Spans whose anchors did not move stay as they were. Analyze, Seed, move, add, and delete verify the affected segments and save the new approximations as the current working version. Opening reads the active session, or the last saved edit when the session is new, and draws those stored fits. The interface always shows that latest version. Confirm writes the stable verified system to `systems/<system>.json`. Later calculations use only that confirmed file. View confirmed draws the accepted dataset without replacing the working version. Rollback restores the working version to the confirmed dataset. Clear history keeps the primary config and the confirmed version, and removes drafts, sessions, and intermediate undo. Moving a point onto another point merges them into that one coordinate, and the review status names the point they merged with. A section left with one anchor after that merge is removed, and Confirm writes the remaining fitted spans. A temperature read from the plot is stored and shown to 0.1 °C.
Add point on a selected curve finds the two nearest anchors. If the click lies between them, that span becomes two spans through the new anchor. If the click is on the same side of both anchors, the curve continues from the nearer anchor to the new point. Each new span is traced again on the printed stroke and fitted to that stroke. A click within 16 px of the printed stroke is moved onto it.
Deleting an anchor joins its two neighbours with one span. That span is traced again on the printed stroke and fitted to that stroke. The other spans stay. Deleting a section end that belongs to a named junction keeps the section and refits it onto that junction.

Every binary uses this construction. Each configured segment (`trace`, `straight`, `flat`) is fitted on its own, so a segment end stays an anchor. `"curveFit": false` keeps the composition grid. Ternary boundary curves, isotherms, inversion curves, and two-liquid branches stay on their polylines until the follow-up in `shared/processed/phase-diagrams/OPEN_ITEMS.md` §5.

Implementation: `snap_trace_mark`, `extract_curve_points`, `trim_axis_run`, `construct_curve`, `construct_manual_curve`, `fit_curve_segment`, `find_critical_points`.
