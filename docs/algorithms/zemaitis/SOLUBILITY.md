# Solubility product from a known saturation molality

**Source:** `Zemaitis1986`, PDF pages 267 and 270–271. The activity coefficient
and, for a hydrate, the water activity come from the single-salt models in
this directory.

This is the handbook’s saturation step for a salt that has no Conde
solubility polynomial. It does not read Appendix B. The Gibbs-energy route,
equations (3.9) and (3.15), needs that table, and the table was not promoted.

## Fix `K_sp` at one known point

PDF page 270, for precipitate `ca · h H₂O`:

```
K_sp = a_c^(ν_c) a_a^(ν_a) a_w^(ν_w)
     = (γ_c m_c)^(ν_c) (γ_a m_a)^(ν_a) a_w^(ν_w)     (5.55)
```

PDF page 271 rewrites that with the mean activity coefficient:

```
K_sp = (Q γ± m)^ν a_w^h                         (5.56)
mᵢ = νᵢ m
```

The algebraic line for `Q` on that page is not clean enough to copy. The same
paragraph states the values to use: `Q = 1` for a 1–1 salt and for a 2–2 salt,
and `Q = 4^(1/3)` for a 1–2 or 2–1 salt. For an anhydrous solid the water
term is omitted.

The known input is a saturation molality at a temperature where the chosen
activity model is inside its stored range. Evaluate `γ±` and, if the solid is
a hydrate, `a_w` at that point, and store `K_sp`. The saturation molality is
data (a phase-diagram anchor or a stated experimental molality). It is not
fitted from a verification example.

## Solve at another temperature

Hold that `K_sp` and solve (5.56) for `m` at the new temperature, with `γ±(T, m)`
and `a_w(T, m)` from the same model. The book uses Newton’s method. This
project finds the same root with `brentq`. No root inside the model’s
concentration range is a refusal, not a guess.

A hydrate keeps `a_w^h`, so the model must be one that supplies water activity
([WATER_ACTIVITY.md](./WATER_ACTIVITY.md)). Chen supplies `γ±` only, and can
close (5.56) for an anhydrous solid.

The mixed-salt program on PDF pages 270–271 (NaCl with Na₂SO₄, invariant
points, two solids) is not this step. One salt, one precipitate.
