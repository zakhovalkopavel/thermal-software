"""Extract narrative-chapter equations from NSRDS-21 theory text.

Targets numbered forms such as ``I-3.0-1`` / ``(1)`` and Arrhenius / TST
relations in sections I–VI. Reaction data-sheet Preferred blocks stay in
``parse_data_sheets.py``.

Refs:
  [74] NSRDS21
"""

from __future__ import annotations

import re
from typing import Any, Optional


_NUMBERED_SECTION = re.compile(
    r"(?P<body>.+?)\s*(?:\\quad\s*)?"
    r"(?:\\text\{)?"
    r"(?P<label>(?:[IVX]+)-[\d.]+-\d+|\(\d+\))"
    r"(?:\})?\s*$",
    re.S,
)
_THERMO_REL = re.compile(
    r"(?P<body>(?:(?:\\)?log\s*k|(?:\\)?log\s*A|k\s*=|K\s*=|"
    r"\\Delta\s*[SHG]|Δ[SHG]|Delta\s*[SHG]|"
    r"\\theta|θ\s*=).+)",
    re.I,
)
_T_INTERVAL = re.compile(
    r"(?:between|from|over|for|at)\s+"
    r"(?P<a>\d+(?:\.\d+)?)\s*(?:°?C|K)?\s*(?:to|–|-|and)\s*"
    r"(?P<b>\d+(?:\.\d+)?)\s*(?P<u>°?C|K)?",
    re.I,
)
_TEXT_CMD = re.compile(r"\\text\{([^}]*)\}")
_MATH_CMD = re.compile(r"\\[a-zA-Z]+\{([^}]*)\}")
_BARE_CMD = re.compile(r"\\[a-zA-Z]+")


class ChapterEquations:
    """Static extractor for equations inside a chapter text window."""

    @staticmethod
    def extract(
        text: str,
        *,
        printed_page: Optional[int] = None,
    ) -> list[dict[str, Any]]:
        """Return equation objects in document order for one text slice."""
        if not (text or "").strip():
            return []
        lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
        out: list[dict[str, Any]] = []
        seen: set[tuple[Any, ...]] = set()
        for chunk, ctx_before, ctx_after in ChapterEquations._candidate_chunks(
            lines
        ):
            eq = ChapterEquations._parse_chunk(
                chunk,
                context_before=ctx_before,
                context_after=ctx_after,
                printed_page=printed_page,
            )
            if not eq:
                continue
            key = (eq.get("number"), eq.get("expression"))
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
            if ChapterEquations._looks_like_equation_line(line):
                before = " ".join(lines[max(0, i - 2) : i])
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
        if re.search(
            r"(?:\\text\{)?(?:[IVX]+)-[\d.]+-\d+\}?\s*$",
            line,
        ):
            return True
        if re.search(r"\(\d+\)\s*$", line):
            return True
        plain = ChapterEquations._detex(line)
        if re.search(r"(?:=|→|⇌)", line) and re.search(
            r"(?:\\log|log\s*k|log\s*A|\\theta|θ|\\Delta|Δ|"
            r"k\s*=|K\s*=|A\s*=|\\frac|\\text\{)",
            line,
            re.I,
        ):
            return True
        if re.search(
            r"^(?:k|K|log\s*k|log\s*A|θ|theta)\s*=",
            plain,
            re.I,
        ):
            return True
        return False

    @staticmethod
    def _parse_chunk(
        chunk: str,
        *,
        context_before: str,
        context_after: str,
        printed_page: Optional[int],
    ) -> Optional[dict[str, Any]]:
        raw = chunk.strip()
        if not raw or len(raw) > 1200:
            return None
        number: Optional[str] = None
        body = raw
        flat = raw.replace("\n", " ")
        nm = _NUMBERED_SECTION.search(flat)
        if nm:
            number = nm.group("label").strip("()")
            body = nm.group("body").strip()
        else:
            rm = _THERMO_REL.search(raw)
            if not rm and "=" not in raw and "→" not in raw:
                return None
            if rm:
                body = rm.group("body").strip()
        latex = ChapterEquations._normalize_latex(body)
        expression = ChapterEquations._detex(body)
        expression = re.sub(r"\s+", " ", expression).strip(" ;,")
        expression = re.sub(r"\s*\(\d+\)\s*$", "", expression).strip()
        expression = re.sub(
            r"\s*[IVX]+-[\d.]+-\d+\s*$", "", expression
        ).strip()
        latex = re.sub(r"\s*\(\d+\)\s*$", "", latex).strip()
        latex = re.sub(r"\s*[IVX]+-[\d.]+-\d+\s*$", "", latex).strip()
        if not ChapterEquations._is_plausible_equation(
            expression, number=number
        ):
            return None
        context = f"{context_before} {raw} {context_after}"
        boundaries = ChapterEquations._boundaries(context)
        return {
            "kind": ChapterEquations._classify(expression, number),
            "latex": latex,
            "expression": expression,
            "formulas": [],
            "boundaries": boundaries if boundaries else None,
            "number": number,
            "printed_page": printed_page,
            "raw_text": ChapterEquations._detex(raw)[:500],
        }

    @staticmethod
    def _normalize_latex(body: str) -> str:
        tex = body.strip()
        tex = re.sub(r"<[^>]+>", " ", tex)
        tex = tex.replace("&amp;", "&").replace("&nbsp;", " ")
        tex = re.sub(r"[ \t]+", " ", tex)
        tex = re.sub(r"\s*\n\s*", " ", tex).strip()
        return tex

    @staticmethod
    def _detex(value: str) -> str:
        text = value.replace("−", "-").replace("–", "-")
        while "\\\\" in text:
            text = text.replace("\\\\", "\\")
        text = _TEXT_CMD.sub(r"\1", text)
        text = re.sub(
            r"\\frac\{([^{}]+)\}\{([^{}]+)\}",
            r"(\1)/(\2)",
            text,
        )
        text = _MATH_CMD.sub(r"\1", text)
        for tex, plain in (
            ("\\rightarrow", "→"),
            ("\\leftarrow", "←"),
            ("\\rightleftharpoons", "⇌"),
            ("\\simeq", "≃"),
            ("\\approx", "≈"),
            ("\\exp", "exp"),
            ("\\ln", "ln"),
            ("\\log", "log"),
            ("\\theta", "θ"),
            ("\\Delta", "Delta "),
            ("\\circ", ""),
            ("^\\circ", ""),
            ("\\times", "x"),
            ("\\cdot", "x"),
        ):
            text = text.replace(tex, plain)
        text = _BARE_CMD.sub("", text)
        text = text.replace("{", "").replace("}", "")
        text = text.replace("^", "")
        text = re.sub(r"_\{([^}]+)\}", r"\1", text)
        text = re.sub(r"_(\d+)", r"\1", text)
        text = re.sub(r"\s+", " ", text).strip()
        return text

    @staticmethod
    def _is_plausible_equation(
        expression: str, *, number: Optional[str]
    ) -> bool:
        if len(expression) < 3 or len(expression) > 240:
            return False
        low = expression.casefold()
        if low.startswith("page ") or "....." in expression:
            return False
        if re.match(
            r"^(?:consequently|where|most|these|such|when|hence|thus|if|"
            r"although|since|for\s+example|with\b)",
            low,
        ):
            return False
        if not re.search(r"(?:=|→|⇌|≃|≈)", expression):
            return False
        if number is not None:
            left_n = re.split(r"\s*(?:=|→|⇌|≃|≈)\s*", expression, maxsplit=1)[
                0
            ]
            if len(left_n.split()) > 8:
                return False
            return True
        left = re.split(r"\s*(?:=|→|⇌|≃|≈)\s*", expression, maxsplit=1)[0]
        if len(left.split()) > 6:
            return False
        if not re.search(
            r"(?:log|k|K|A|θ|theta|Delta|Δ|E|R|T)",
            left,
            re.I,
        ):
            return False
        return True

    @staticmethod
    def _boundaries(context: str) -> dict[str, Any]:
        plain = ChapterEquations._detex(context)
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
        if re.search(r"\bhigh[- ]pressure\b|unimolecular\b", plain, re.I):
            notes.append("high-pressure unimolecular limit")
        if re.search(r"\btransition\s+state\b", plain, re.I):
            notes.append("transition-state theory context")
        if notes:
            bounds["notes"] = notes
        return bounds

    @staticmethod
    def _classify(expression: str, number: Optional[str]) -> str:
        low = expression.casefold()
        if re.search(r"\blog\s*k\s*=", low) or (
            re.search(r"\bk\s*=", low)
            and ("exp" in low or "e^" in low or "/θ" in low or "/theta" in low)
        ):
            return "rate_constant"
        if re.search(r"\blog\s*a\s*=", low) or re.search(
            r"\ba\s*=", low
        ):
            return "arrhenius_a_factor"
        if "delta" in low or "Δ" in expression:
            return "thermo_relation"
        if number is not None:
            return "numbered_equation"
        return "relation"
