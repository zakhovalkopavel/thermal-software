"""Extract narrative-chapter equations with formulas and applicability bounds.

Targets Stern front-matter kinetics / equilibria text (numbered eqs, reactions,
fef / ΔG / K relations). Density-side liquid fits and braced α systems stay in
``stern_equations.py``.

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

import re
from typing import Any, Optional

from stern_nsrds.stern_json_values import SternJsonValues

_NUMBERED = re.compile(
    r"(?P<body>.+?)\s*(?:\\quad\s*)?\((?P<num>\d+)\)\s*$",
    re.S,
)
_REACTION = re.compile(
    r"(?P<body>(?:\\text\{)?(?:[A-Z][a-z]?\d*){1,8}.+?"
    r"\s*(?:=|⇌|→|\\(?:right|left)?(?:arrow|leftharpoons|rightleftharpoons))\s*"
    r".+)",
    re.I,
)
_THERMO_REL = re.compile(
    r"(?P<body>(?:fef|Delta\s*G|ΔG|\\Delta\s*G|K\s*=|k\s*=|v\s*=|R\s*=|"
    r"\\dot\{\\alpha\}|\\alpha\s*=|dN/dt|N\s*=|"
    r"\\frac\{d\\alpha\}\{dt\}).+)",
    re.I,
)
_FORMULA_TOKEN = re.compile(
    r"\b("
    r"MCO3|MSO4|CaCO3|CdCO3|Ag2CO3|MgCO3|BaCO3|SrCO3|Na2CO3|K2CO3|Li2CO3|"
    r"FeCO3|MnCO3|PbCO3|ZnCO3|CuCO3|NiCO3|CoCO3|"
    r"Al2\(SO4\)3|Al2\(SO4\)3|FeSO4|CuSO4|MnSO4|Ag2SO4|SnSO4|"
    r"SO3|SO2|CO2|CO|O2|CaO|MgO|MO"
    r")\b",
    re.I,
)
_T_INTERVAL = re.compile(
    r"(?:between|from|over|for|at)\s+"
    r"(?P<a>\d+(?:\.\d+)?)\s*(?:°?C|K)?\s*(?:to|–|-|and)\s*"
    r"(?P<b>\d+(?:\.\d+)?)\s*(?P<u>°?C|K)?",
    re.I,
)
_ALPHA_NOTE = re.compile(
    r"\balpha\b|\bα\b|fraction\s+decomposed",
    re.I,
)
_PRESSURE_NOTE = re.compile(
    r"\b(?:p\s*=\s*0|in vacuum|p_e|P_e|sweep gas|p\s*<\s*p_e|"
    r"constant\s+pressure|pressure\s+dependence)\b",
    re.I,
)
_GEOMETRY_NOTE = re.compile(
    r"\b(?:spherical\s+particles?|cylindrical|powder|single\s+crystal|"
    r"nucle(?:us|i|ation)|interface|early\s+stages)\b",
    re.I,
)


class SternChapterEquations:
    """Static extractor for equations inside a chapter text window."""

    @staticmethod
    def extract(
        text: str,
        *,
        pdf_page: Optional[int] = None,
        printed_page: Optional[int] = None,
    ) -> list[dict[str, Any]]:
        """Return equation objects in document order for one text slice."""
        if not (text or "").strip():
            return []
        lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
        out: list[dict[str, Any]] = []
        seen: set[tuple[Any, ...]] = set()
        # Prefer TeX-ish / display lines; also scan joined short windows
        candidates = SternChapterEquations._candidate_chunks(lines)
        for chunk, ctx_before, ctx_after in candidates:
            eq = SternChapterEquations._parse_chunk(
                chunk,
                context_before=ctx_before,
                context_after=ctx_after,
                pdf_page=pdf_page,
                printed_page=printed_page,
            )
            if not eq:
                continue
            key = (
                eq.get("number"),
                eq.get("expression"),
                eq.get("pdf_page"),
            )
            if key in seen:
                continue
            seen.add(key)
            out.append(eq)
        return out

    @staticmethod
    def _candidate_chunks(
        lines: list[str],
    ) -> list[tuple[str, str, str]]:
        chunks: list[tuple[str, str, str]] = []
        i = 0
        while i < len(lines):
            line = lines[i]
            # Multi-line aligned blocks
            if "\\begin{aligned}" in line or "\\begin{array}" in line:
                buf = [line]
                j = i + 1
                while j < len(lines) and not re.search(
                    r"\\end\{(?:aligned|array)\}", lines[j]
                ):
                    buf.append(lines[j])
                    j += 1
                if j < len(lines):
                    buf.append(lines[j])
                body = "\n".join(buf)
                # Pull trailing ``(N)`` onto the math block when OCR split it
                if j + 1 < len(lines) and re.match(
                    r"^\(\d+\)$", lines[j + 1].strip()
                ):
                    j += 1
                    body = f"{body} {lines[j].strip()}"
                before = " ".join(lines[max(0, i - 2) : i])
                after = " ".join(lines[j + 1 : min(len(lines), j + 3)])
                chunks.append((body, before, after))
                i = j + 1
                continue
            if SternChapterEquations._looks_like_equation_line(line):
                before = " ".join(lines[max(0, i - 2) : i])
                after = " ".join(lines[i + 1 : min(len(lines), i + 3)])
                # Join continuation if next line continues the math
                body = line
                j = i
                while j + 1 < len(lines) and re.match(
                    r"^(?:\\\\|=|\\frac|and\b|\+|−|-)",
                    lines[j + 1],
                ):
                    j += 1
                    body = f"{body}\n{lines[j]}"
                    after = " ".join(lines[j + 1 : min(len(lines), j + 3)])
                chunks.append((body, before, after))
                i = j + 1
                continue
            i += 1
        return chunks

    @staticmethod
    def _looks_like_equation_line(line: str) -> bool:
        if re.search(r"\(\d+\)\s*$", line):
            return True
        plain = SternJsonValues.detex(line)
        if re.search(
            r"(?:=|⇌|→|\\(?:right|left)?(?:arrow|leftharpoons|rightleftharpoons))",
            line,
        ) and re.search(
            r"(?:MCO3|MSO4|CO2|SO3|fef|Delta|ΔG|\\Delta|\\alpha|\\text\{|"
            r"dN/dt|\\frac|K\s*=|R\s*=|v\s*=|k_)",
            line,
            re.I,
        ):
            return True
        if re.search(
            r"(?:=|⇌|→)",
            plain,
        ) and re.search(
            r"(?:MCO3|MSO4|CO2|SO3|fef|Delta|MO\b|α|k1|k2)",
            plain,
            re.I,
        ):
            return True
        if re.search(r"^(?:fef|Delta\s*G|ΔG|K|k|v|R)\s*=", plain, re.I):
            return True
        return False

    @staticmethod
    def _parse_chunk(
        chunk: str,
        *,
        context_before: str,
        context_after: str,
        pdf_page: Optional[int],
        printed_page: Optional[int],
    ) -> Optional[dict[str, Any]]:
        raw = chunk.strip()
        if not raw or len(raw) > 1200:
            return None
        number: Optional[int] = None
        body = raw
        nm = _NUMBERED.search(raw.replace("\n", " "))
        if nm:
            number = int(nm.group("num"))
            body = nm.group("body").strip()
        else:
            # Keep reaction / thermo bodies
            rm = _REACTION.search(raw) or _THERMO_REL.search(raw)
            if not rm and "=" not in raw and "⇌" not in raw:
                return None
            if rm:
                body = rm.group("body").strip()
        latex = SternChapterEquations._normalize_latex(body)
        expression = SternJsonValues.detex(body)
        expression = re.sub(
            r"\b(?:begin|end)(?:aligned|array)[a-z]*\b",
            " ",
            expression,
            flags=re.I,
        )
        expression = expression.replace("&", " ").replace("\\#", "#")
        expression = re.sub(r"\s*=\s*=\s*", " = ", expression)
        expression = re.sub(r"\s+", " ", expression).strip(" ;,")
        # Drop trailing bare equation number left in expression text
        expression = re.sub(r"\s*\(\d+\)\s*$", "", expression).strip()
        latex = re.sub(r"\s*\(\d+\)\s*$", "", latex).strip()
        if not SternChapterEquations._is_plausible_equation(
            expression, number=number
        ):
            return None
        context = f"{context_before} {raw} {context_after}"
        formulas = SternChapterEquations._formulas(
            f"{expression} {context_before} {context_after}"
        )
        # Prefer formulas that appear in the expression itself
        in_expr = SternChapterEquations._formulas(expression)
        if in_expr:
            formulas = in_expr
        boundaries = SternChapterEquations._boundaries(context, expression)
        kind = SternChapterEquations._classify(expression, number)
        entry: dict[str, Any] = {
            "kind": kind,
            "latex": latex,
            "expression": expression,
            "formulas": formulas,
            "boundaries": boundaries if boundaries else None,
            "number": number,
            "pdf_page": pdf_page,
            "printed_page": printed_page,
            "raw_text": SternJsonValues.detex(raw)[:500],
        }
        return entry

    @staticmethod
    def _normalize_latex(body: str) -> str:
        """Keep TeX math for JSON; trim HTML/noise, preserve commands."""
        tex = body.strip()
        tex = re.sub(r"<[^>]+>", " ", tex)
        tex = tex.replace("&amp;", "&").replace("&nbsp;", " ")
        tex = re.sub(r"[ \t]+", " ", tex)
        tex = re.sub(r"\s*\n\s*", " ", tex).strip()
        return tex

    @staticmethod
    def _is_plausible_equation(
        expression: str, *, number: Optional[int]
    ) -> bool:
        if len(expression) < 3 or len(expression) > 240:
            return False
        low = expression.casefold()
        if low.startswith("page ") or "....." in expression:
            return False
        # Glossary / units dump (symbols paragraph)
        if re.match(
            r"^(?:j|cal|p|t(?:\s*\(k\))?|r)\s*=\s*"
            r"(?:joule|thermochemical|pressure|temperature|gas\s+constant)",
            low,
        ):
            return False
        if re.match(
            r"^(?:consequently|where|most|these|such|when|hence|thus|if|"
            r"although|since|for\s+example|sented)\b",
            low,
        ):
            return False
        # Require a real relation operator (not α(=fraction …))
        if not re.search(
            r"(?<![\(=])\s*(?:=|⇌|→)\s*(?![\)$])",
            expression,
        ) and number is None:
            return False
        if not re.search(r"(?:=|⇌|→|≃|≈)", expression):
            return False
        if number is not None:
            left_n = re.split(r"\s*(?:=|⇌|→|≃|≈)\s*", expression, maxsplit=1)[0]
            if len(left_n.split()) > 8:
                return False
            return True
        left = re.split(r"\s*(?:=|⇌|→|≃|≈)\s*", expression, maxsplit=1)[0]
        # LHS should look like math / formula, not a sentence
        if len(left.split()) > 6:
            return False
        if not re.search(
            r"(?:[A-Z][a-z]?\d*|fef|Delta|Δ|α|k\d*|K|R|v|N|dN|dα|dm|"
            r"G_T|H_T|S_T|P_)",
            left,
        ):
            return False
        return True

    @staticmethod
    def _formulas(context: str) -> list[str]:
        plain = SternJsonValues.detex(context)
        found: list[str] = []
        seen: set[str] = set()
        for m in _FORMULA_TOKEN.finditer(plain):
            tok = m.group(1)
            # Normalize casing for element symbols already correct in pattern
            key = tok
            if key in seen:
                continue
            seen.add(key)
            found.append(key)
        return found

    @staticmethod
    def _boundaries(context: str, expression: str) -> dict[str, Any]:
        plain = SternJsonValues.detex(context)
        bounds: dict[str, Any] = {}
        notes: list[str] = []
        tm = _T_INTERVAL.search(plain)
        if tm:
            unit = (tm.group("u") or "K").replace("°", "")
            if unit.upper() == "C":
                bounds["T_interval_C"] = [
                    float(tm.group("a")),
                    float(tm.group("b")),
                ]
            else:
                bounds["T_interval_K"] = [
                    float(tm.group("a")),
                    float(tm.group("b")),
                ]
        if re.search(
            r"fraction\s+decomposed|\\alpha\s*\(=\s*fraction",
            plain,
            re.I,
        ) or (
            "α" in expression
            and re.search(r"fraction\s+decomposed", plain, re.I)
        ):
            bounds.setdefault("variables", {})
            bounds["variables"]["alpha"] = {
                "meaning": "fraction_decomposed",
                "range": [0, 1],
            }
            notes.append("α = fraction decomposed")
        elif re.search(
            r"linear\s+expansion|thermal\s+expansion|10\^?6|10\^?9",
            plain,
            re.I,
        ) and ("α" in expression or "alpha" in expression.casefold()):
            bounds.setdefault("variables", {})
            bounds["variables"]["alpha"] = {
                "meaning": "linear_thermal_expansion_coefficient",
            }
            notes.append("α = linear thermal expansion coefficient")
        if _PRESSURE_NOTE.search(plain):
            notes.append("pressure-dependent rate / equilibrium context")
            if re.search(r"\bp\s*=\s*0\b|in vacuum", plain, re.I):
                bounds["pressure"] = "vacuum_or_p_equals_0"
            elif re.search(r"p_e|P_e", plain):
                bounds["pressure"] = "relative_to_equilibrium_p_e"
        if _GEOMETRY_NOTE.search(plain):
            if re.search(r"spherical\s+particles?", plain, re.I):
                bounds["geometry"] = "spherical_particle"
            elif re.search(r"cylindrical", plain, re.I):
                bounds["geometry"] = "cylindrical"
            elif re.search(r"early stages", plain, re.I):
                bounds["regime"] = "early_stages_nucleation"
            else:
                notes.append("solid-state interface / nucleation model")
        if re.search(r"\bwhen\s+P\s*=\s*0\b", plain, re.I):
            bounds["condition"] = "P = 0"
        if re.search(r"\bwhen\s+P\s*=\s*P_e\b", plain, re.I):
            bounds["condition"] = "P = P_e"
        if notes:
            bounds["notes"] = notes
        return bounds

    @staticmethod
    def _classify(expression: str, number: Optional[int]) -> str:
        low = expression.casefold()
        if re.search(r"\b(?:mco3|mso4|caco3|so3|co2)\b.*=", low):
            return "chemical_reaction"
        if "fef" in low:
            return "free_energy_function"
        if "delta g" in low or low.startswith("δg") or "δg" in low:
            return "gibbs_energy"
        if re.search(r"\bk\s*=", low) and (
            "exp" in low or "e^" in low or "rt" in low
        ):
            return "rate_constant"
        if number is not None:
            return "numbered_equation"
        if re.search(r"\b(?:dα/dt|dalpha|dn/dt|α\s*=|alpha\s*=)", low):
            return "kinetic_rate_law"
        return "relation"
