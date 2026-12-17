# Water activity and boiling point

**Source:** `Zemaitis1986`, PDF pages 93, 264 and 627, together with the
osmotic coefficients in [PITZER.md](./PITZER.md), [BROMLEY.md](./BROMLEY.md)
and [MEISSNER.md](./MEISSNER.md).

Water activity is the ratio the book prints as equation (4.47):

\[
a_w
  = \frac{\text{vapour pressure of water over the solution}}
         {\text{vapour pressure of pure water}}.
\]

The boiling step does not add a handbook root finder. Once `a_w(T, w)` is
known, the existing solution-property solver finds `T_b` with `brentq` on

\[
a_w(T, w)\, P_{\mathrm{sat},w}(T) - P = 0
\]

inside the published water temperature window. `P_sat,w` comes from
`CompoundPropertyResolver`. Outside a model’s stored concentration range the
activity is refused, and so is the boiling point.

LiCl and CaCl₂ keep the Conde relative vapour pressure. A handbook `a_w` for
those two salts, if it is later evaluated, is a second result, not a
replacement.

## Which model supplies `a_w`

| Model | Route | Ready for a 1–1 salt with a stored range |
|---|---|---|
| Pitzer | `φ` from (5.53), then (2.30) or (4.50) | Yes. A 2–1 salt waits on the scaled-column check in [PITZER.md](./PITZER.md) |
| Bromley | `φ` from (5.51), then (2.30) or (4.50) | Yes when the ionic-strength limit is stored |
| Meissner | integral (4.48) | The formula is this one. The call stays refused while the q row has no molality bound |
| Chen | none printed | Activity coefficient only. See [CHEN.md](./CHEN.md) |

Equation (2.30), PDF page 627, is the natural-log form:

\[
\ln a_w^\circ = -\frac{M_s \nu m}{1000}\, \phi.
\]

\(M_s = 18.02\) for water (PDF page 264). \(\nu\) is the number of ions the salt
dissociates into. Equation (4.50) is the common-log form of the same
relation, with the factor `55.51 × 2.303` written out. Use the constant that
belongs to the equation being evaluated. Do not replace 55.51 with the 55.508
of the density chapter.

The Meissner integral has no printed closed form. A later implementation may
integrate it only with the approved numerical wrapper, and only after
checking that no closed form of (4.48) has been written down from this
source.

## One salt

PDF pages 264–265 mix pure-solution water activities with weights `Wᵢⱼ`.
That mixing step is out of scope. Each model above is evaluated for the
single salt in the request.
