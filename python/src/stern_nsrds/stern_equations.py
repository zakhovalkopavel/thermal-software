"""Detect Stern density-related equations and classify their sense.

Two families appear next to Density tables:

- **liquid_density_fit** — ``d = a - b×10⁻³ T (Tmin–Tmax K)`` for molten salts
  (Li₂CO₃, K₂CO₃, Na₂CO₃, …).
- **thermal_expansion_system** — braced ``α`` (cases / ``\\left\\{``) for solid
  polymorphs over temperature intervals and optical-axis orientations
  (CaCO₃ calcite/aragonite, FeCO₃ siderite, MgCO₃ magnesite).

Refs:
  [78] SternNSRDS30
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any, Optional

from stern_nsrds.stern_json_values import SternJsonValues

_DENSITY_FIT = re.compile(
    r"d\s*=\s*(?P<a>[+-]?\d+(?:\.\d+)?)\s*"
    r"(?P<sign>[+-])\s*(?P<b>\d+(?:\.\d+)?)\s*"
    r"(?:x|×|\\times)\s*10\s*(?:\^)?\s*-?\s*3\s*"
    r"T\s*"
    r"(?:\()?(?P<t0>\d+)\s*[–\-]\s*(?P<t1>\d+)\s*(?:\\text\{\s*)?K?",
    re.I,
)
_FIT_INTRO = re.compile(r"liquid\s+data\s+are\s+fitted", re.I)
_SUBSTANCE = re.compile(
    r"(?P<form>(?:[A-Z][a-z]?\d*){1,6}(?:CO3)?)\s*[:\s]*"
    r"(?P<poly>Calcite|Aragonite|Siderite|Magnesite|witherite)?",
    re.I,
)
_CASES = re.compile(
    r"\\begin\{cases\}(.*?)\\end\{cases\}",
    re.I | re.S,
)
_LEFT_BRACE = re.compile(
    r"\\left\\?\s*\{\s*\\begin\{array\}.*?\\end\{array\}\s*\\right\.?",
    re.I | re.S,
)
_ALPHA_BRANCH = re.compile(
    r"(?:\\alpha|α|alpha)_?(?P<sub>\d+)?(?:\^\{?(?P<sup>\d+)\}?)?\s*"
    r"(?:\((?P<lo>\d+)\s*(?:\\circ|°)?\s*(?:to|–|-)\s*(?P<hi>\d+)\s*(?:\\circ|°)?\))?\s*"
    r"=\s*(?P<rhs>[^\\;]+?)(?=(?:\\alpha|α|and\s+\\alpha|\\\\|$))",
    re.I,
)


class SternEquations:
    """Static extractors for density-side equation systems."""

    @staticmethod
    def extract_from_ocr_dir(
        ocr_dir: Path,
        *,
        printed_offset: int,
    ) -> list[dict[str, Any]]:
        """Return all detected equations in PDF page / block order."""
        from stern_nsrds.parse_ocr_blocks import OcrBlockParser

        out: list[dict[str, Any]] = []
        pending_fit_intro: Optional[int] = None
        current_density_formula: Optional[str] = None
        for path in sorted(ocr_dir.glob("page-*.ocr.json")):
            pdf_page = OcrBlockParser.pdf_page_from_name(path.name)
            if pdf_page is None:
                continue
            printed = pdf_page - printed_offset if pdf_page > printed_offset else None
            payload = json.loads(path.read_text(encoding="utf-8"))
            blocks = payload.get("blocks") or []
            current_density_formula = None
            for bi, block in enumerate(blocks):
                if block.get("skipped"):
                    continue
                html = (block.get("html") or "").strip()
                if not html:
                    continue
                plain = OcrBlockParser.html_to_text(html)
                text = SternJsonValues.detex(plain)

                dm = re.search(
                    r"Density\s+of\s+"
                    r"((?:\\\\text\{)?(?:[A-Z][a-z]?\d*){1,6}(?:CO3|SO4)?)",
                    text,
                    re.I,
                )
                if dm:
                    frag = SternJsonValues.formula_token(dm.group(1))
                    if frag and re.match(
                        r"^(?:[A-Z][a-z]?\d*){1,6}(?:CO3|SO4)?$", frag
                    ):
                        current_density_formula = frag
                    if re.match(r"^Density\s+of\s+\S+\s*$", text.strip(), re.I):
                        continue

                if _FIT_INTRO.search(text):
                    pending_fit_intro = pdf_page
                    continue

                fit = SternEquations._parse_density_fit(
                    text,
                    html=html,
                    pdf_page=pdf_page,
                    printed_page=printed,
                    block_index=bi,
                    after_intro=(pending_fit_intro == pdf_page),
                    formula=current_density_formula,
                )
                if fit:
                    out.append(fit)
                    pending_fit_intro = None
                    continue

                for eq in SternEquations._parse_thermal_expansion(
                    text,
                    html=html,
                    pdf_page=pdf_page,
                    printed_page=printed,
                    block_index=bi,
                ):
                    out.append(eq)
        return out

    @staticmethod
    def attach_to_sections(
        sections: list[Any],
        equations: list[dict[str, Any]],
    ) -> None:
        """Attach matching equations onto each salt section (by formula/name)."""
        for section in sections:
            matched: list[dict[str, Any]] = []
            form = (getattr(section, "formula", None) or "").casefold()
            name = (getattr(section, "name", None) or "").casefold()
            pages = set(getattr(section, "pdf_pages", None) or [])
            for eq in equations:
                eq_form = (eq.get("formula") or "").casefold()
                eq_page = eq.get("pdf_page")
                if eq_form and form and eq_form == form:
                    matched.append(eq)
                elif eq_form and eq_form in name:
                    matched.append(eq)
                elif eq_page in pages and eq.get("kind") == "liquid_density_fit":
                    # Same-page liquid fit after Density of X (formula may be missing)
                    if not eq_form or not form or eq_form == form:
                        matched.append(eq)
            # Dedup by (kind, pdf_page, block_index, expression)
            seen: set[tuple[Any, ...]] = set()
            uniq: list[dict[str, Any]] = []
            for eq in matched:
                key = (
                    eq.get("kind"),
                    eq.get("pdf_page"),
                    eq.get("block_index"),
                    eq.get("expression") or eq.get("raw_text"),
                )
                if key in seen:
                    continue
                seen.add(key)
                uniq.append(eq)
            section.equations = uniq
            # Convenience: liquid fits also on density.liquid_fits
            density = getattr(section, "density", None)
            if isinstance(density, dict):
                fits = [e for e in uniq if e.get("kind") == "liquid_density_fit"]
                systems = [
                    e for e in uniq if e.get("kind") == "thermal_expansion_system"
                ]
                if fits:
                    density["liquid_fits"] = fits
                    if len(fits) == 1:
                        density["liquid_fit"] = fits[0].get("expression")
                if systems:
                    density["thermal_expansion"] = systems

    @staticmethod
    def _parse_density_fit(
        text: str,
        *,
        html: str,
        pdf_page: int,
        printed_page: Optional[int],
        block_index: int,
        after_intro: bool,
        formula: Optional[str] = None,
    ) -> Optional[dict[str, Any]]:
        m = _DENSITY_FIT.search(text.replace("–", "-"))
        if not m and not re.search(r"d\s*=", text):
            return None
        if not m:
            # Looser fallback
            m2 = re.search(
                r"d\s*=\s*([+-]?\d+(?:\.\d+)?)\s*([+-])\s*(\d+(?:\.\d+)?)\s*"
                r"(?:x|×)\s*10-3\s*T\s*\(?\s*(\d+)\s*-\s*(\d+)",
                text.replace("–", "-"),
                re.I,
            )
            if not m2:
                return None
            a = float(m2.group(1))
            sign = 1.0 if m2.group(2) == "+" else -1.0
            b = sign * float(m2.group(3)) * 1e-3
            t0, t1 = int(m2.group(4)), int(m2.group(5))
            expr = SternJsonValues.detex(text)
        else:
            a = float(m.group("a"))
            sign = 1.0 if m.group("sign") == "+" else -1.0
            b = sign * float(m.group("b")) * 1e-3
            t0, t1 = int(m.group("t0")), int(m.group("t1"))
            expr = (
                f"d = {a} {m.group('sign')} {m.group('b')} x 10-3 T "
                f"({t0}-{t1} K)"
            )
        return {
            "kind": "liquid_density_fit",
            "sense": "mass_density_of_liquid_vs_T",
            "property": "d",
            "expression": expr,
            "a": a,
            "b": b,
            "T_interval_K": [t0, t1],
            "formula": formula,
            "polymorph": None,
            "pdf_page": pdf_page,
            "printed_page": printed_page,
            "block_index": block_index,
            "after_fit_intro": after_intro,
            "raw_text": SternJsonValues.detex(text),
            "html": html,
        }

    @staticmethod
    def _parse_thermal_expansion(
        text: str,
        *,
        html: str,
        pdf_page: int,
        printed_page: Optional[int],
        block_index: int,
    ) -> list[dict[str, Any]]:
        has_brace = (
            r"\begin{cases}" in html
            or r"\left\{" in html
            or "cases" in html
            or (
                r"\begin{array}" in html
                and (
                    "alpha" in html.casefold()
                    or "α" in text
                    or "\\alpha" in html
                )
            )
        )
        if not has_brace:
            return []
        if "alpha" not in html.casefold() and "α" not in text and "\\alpha" not in html:
            return []

        results: list[dict[str, Any]] = []
        # Split multi-row tables (Calcite + Aragonite)
        chunks = SternEquations._substance_chunks(html, text)
        for chunk in chunks:
            form = chunk.get("formula")
            poly = chunk.get("polymorph")
            body = chunk.get("body") or ""
            refs = chunk.get("references")
            branches = SternEquations._expansion_branches(body)
            # Propagate chunk-level T span onto branches that lack one
            t_span = chunk.get("T_interval_C")
            if t_span:
                for br in branches:
                    br.setdefault("T_interval_C", t_span)
            entry: dict[str, Any] = {
                "kind": "thermal_expansion_system",
                "sense": "linear_thermal_expansion_coefficient_alpha",
                "property": "alpha",
                "formula": form,
                "polymorph": poly,
                "T_basis": "Celsius_in_source_where_marked",
                "branches": branches,
                "references": refs,
                "pdf_page": pdf_page,
                "printed_page": printed_page,
                "block_index": block_index,
                "raw_text": SternJsonValues.detex(chunk.get("raw") or body),
                "html": chunk.get("html") or html,
            }
            if t_span:
                entry["T_interval_C"] = t_span
            results.append(entry)
        return results

    @staticmethod
    def _substance_chunks(html: str, text: str) -> list[dict[str, Any]]:
        """Split a density-expansion table into per-polymorph chunks."""
        chunks: list[dict[str, Any]] = []
        # Table rows: label | math | refs
        rows = re.findall(r"<tr\b[^>]*>(.*?)</tr>", html, flags=re.I | re.S)
        if rows:
            from stern_nsrds.parse_ocr_blocks import OcrBlockParser

            for tr in rows:
                cells = re.findall(r"<t[dh]\b[^>]*>(.*?)</t[dh]>", tr, flags=re.I | re.S)
                if not cells:
                    continue
                plain_cells = [
                    OcrBlockParser.html_to_text(c) for c in cells
                ]
                label = SternJsonValues.detex(plain_cells[0]) if plain_cells else ""
                body_html = None
                refs = None
                for cell_html, cell_plain in zip(cells, plain_cells):
                    low = cell_html.casefold()
                    if (
                        "cases" in low
                        or r"\left\{" in cell_html
                        or "\\alpha" in cell_html
                        or "alpha" in low
                    ):
                        body_html = cell_html
                    elif re.search(r"\bVol\.", cell_plain) or (
                        re.match(r"^[\d,\s]+[a-z]?$", cell_plain.strip())
                        and len(cell_plain.strip()) < 20
                    ):
                        if "alpha" not in cell_plain.casefold():
                            refs = SternJsonValues.detex(cell_plain) or refs
                    elif re.match(
                        r"^\d+\s*(?:°|\\circ)?\s*[–\-]\s*\d+",
                        cell_plain.strip(),
                    ):
                        # Temperature span column (e.g. aragonite 20–70 °C)
                        pass
                if body_html is None and len(cells) > 1:
                    # Prefer the richest math cell
                    body_html = max(cells[1:], key=len)
                if body_html is None:
                    body_html = tr
                form, poly = SternEquations._formula_polymorph(label)
                if not form:
                    # Label may be empty when substance is inline in body
                    form, poly = SternEquations._formula_polymorph(
                        OcrBlockParser.html_to_text(tr)
                    )
                if (
                    not form
                    and "alpha" not in body_html.casefold()
                    and "α" not in body_html
                    and "\\alpha" not in body_html
                ):
                    continue
                # Interval-only cell beside cases → annotate on chunk
                # (e.g. Aragonite ``20° - 70°``; TeX may keep ``20^\circ``)
                t_span = None
                for cell_plain in plain_cells[1:]:
                    if "alpha" in cell_plain.casefold() or "α" in cell_plain:
                        continue
                    im = re.search(
                        r"(\d+)\s*(?:\^?\s*(?:\\circ|°))?\s*[–\-]\s*"
                        r"(\d+)\s*(?:\^?\s*(?:\\circ|°))?",
                        cell_plain.strip(),
                    )
                    if im and "=" not in cell_plain:
                        t_span = [int(im.group(1)), int(im.group(2))]
                chunks.append(
                    {
                        "formula": form,
                        "polymorph": poly,
                        "body": body_html,
                        "html": tr,
                        "raw": label
                        + " "
                        + OcrBlockParser.html_to_text(body_html),
                        "references": refs,
                        "T_interval_C": t_span,
                    }
                )
        if chunks:
            return chunks
        form, poly = SternEquations._formula_polymorph(text)
        return [
            {
                "formula": form,
                "polymorph": poly,
                "body": html,
                "html": html,
                "raw": text,
                "references": SternEquations._trailing_ref(text),
            }
        ]

    @staticmethod
    def _formula_polymorph(label: str) -> tuple[Optional[str], Optional[str]]:
        s = SternJsonValues.detex(label)
        m = re.search(
            r"(?P<form>[A-Z][a-z]?(?:\d+[A-Z]?[a-z]?)*CO3|[A-Z][a-z]?\d*CO3)\s*"
            r"(?::|\s+)?\s*(?P<poly>Calcite|Aragonite|Siderite|Magnesite)?",
            s,
            re.I,
        )
        if not m:
            m2 = re.search(
                r"(CaCO3|FeCO3|MgCO3|MnCO3|BaCO3|SrCO3|PbCO3|Li2CO3|Na2CO3|K2CO3)",
                s,
                re.I,
            )
            form = m2.group(1) if m2 else None
            poly = None
            for p in ("Calcite", "Aragonite", "Siderite", "Magnesite"):
                if p.casefold() in s.casefold():
                    poly = p
                    break
            return form, poly
        form = re.sub(r"[^A-Za-z0-9]", "", m.group("form"))
        poly = m.group("poly")
        return form, poly.title() if poly else None

    @staticmethod
    def _trailing_ref(text: str) -> Optional[str]:
        m = re.search(r"(9,\s*Vol\.\s*[IVX]+|\d+[a-z]?)\s*$", text)
        return m.group(1) if m else None

    @staticmethod
    def _expansion_branches(body_html: str) -> list[dict[str, Any]]:
        # Prefer working from raw TeX body
        tex = re.sub(r"<[^>]+>", " ", body_html)
        tex = tex.replace("&amp;", "&")
        # OCR often drops ``\begin{cases}`` on a second braced system
        tex = re.sub(
            r"(\\end\{cases\})\s*((?:\\alpha|α))",
            r"\1 \\begin{cases} \2",
            tex,
            flags=re.I,
        )
        branches: list[dict[str, Any]] = []

        parts = _CASES.findall(tex) or _LEFT_BRACE.findall(tex) or [tex]
        # Also fold trailing ``a(T1 to T2)=…`` mean-expansion notes into parts
        trailing = re.findall(
            r"(?<![A-Za-z\\])a\s*\(\s*(\d+)\s*(?:\^?\s*(?:\\circ|°))?\s*"
            r"(?:\\text\{\s*)?(?:to|–|-)\s*(?:\}\s*)?"
            r"(\d+)\s*(?:\^?\s*(?:\\circ|°))?\s*\)\s*=\s*"
            r"([+-]?\d+(?:\.\d+)?)",
            tex,
            flags=re.I,
        )
        for part in parts:
            lines = re.split(r"\\\\|\n", part)
            pending: Optional[dict[str, Any]] = None
            interval: Optional[list[int]] = None
            for line in lines:
                line_s = line.strip()
                if not line_s:
                    continue
                detex_line = SternJsonValues.detex(line_s)
                orient = SternEquations._orientation(line_s)
                im = re.search(
                    r"(\d+)\s*(?:\^?\s*(?:\\circ|°))?\s*(?:to|–|-)\s*"
                    r"(\d+)\s*(?:\^?\s*(?:\\circ|°))?",
                    line_s,
                    re.I,
                )
                # Only treat as branch interval when attached to α(…)
                am = re.search(
                    r"(?:\\alpha|α)\s*(?:_\{?(?P<sub>\d+)\}?)?\s*"
                    r"(?:\^\{?(?P<sup>\d+)\}?)?\s*"
                    r"(?:\((?P<lo>\d+)[^\d]+(?P<hi>\d+)[^)]*\))?\s*"
                    r"=\s*(?P<rhs>.+)",
                    line_s,
                    re.I,
                )
                # Bare ``= value`` continuation after ``and`` (calcite α⁴⁰ second arm)
                bare_eq = re.search(
                    r"(?:^|\band\b)\s*=\s*(?P<rhs>.+)",
                    detex_line,
                    re.I,
                )
                # Continuation: "+ 0.0118t, || opt. axis" or "and -5.5782…"
                # OCR may turn a leading ``+`` into ``·`` / ``x``.
                cont = re.match(
                    r"^(?:and\s+)?(?P<rhs>(?:[+-]|[·•x×]\s*[+]?)?\s*"
                    r"\d+(?:\.\d+)?.*)$",
                    detex_line,
                    re.I,
                )
                # Mean-expansion value alone: ``= 33.9 ||``
                mean_only = re.match(
                    r"^=\s*(?P<v>[+-]?\d+(?:\.\d+)?)\s*(?:\|\||∥|⊥|\\perp)?\s*;?\s*$",
                    detex_line.strip(),
                )
                # Same OCR line can close one arm and open the next after ``and``.
                # Orientation lives in raw TeX (detex drops ‖/⊥).
                and_split_tex = re.search(
                    r"(?P<head>.*?)(?:;?\s*(?:\\text\{\s*)?and(?:\s*\})?\s+)"
                    r"(?P<tail>(?:=|(?:\\alpha|α))\s*.+)$",
                    line_s,
                    re.I,
                )
                if pending and and_split_tex:
                    head = and_split_tex.group("head")
                    head_orient = SternEquations._orientation(head)
                    # ``= 33.9 ||; and α…`` — apply mean value before flush
                    mv = re.search(
                        r"=\s*([+-]?\d+(?:\.\d+)?)",
                        SternJsonValues.detex(head),
                    )
                    if mv:
                        mean = dict(pending.get("mean_expansion") or {})
                        mean["value"] = float(mv.group(1))
                        pending["mean_expansion"] = mean
                    if head_orient or orient or mv:
                        if head_orient or orient:
                            pending["orientation"] = head_orient or orient
                        SternEquations._attach_mean_expansion(pending, head)
                        branches.append(
                            SternEquations._finalize_branch(pending)
                        )
                        pending = None
                        line_s = and_split_tex.group("tail").strip()
                        detex_line = SternJsonValues.detex(line_s)
                        orient = SternEquations._orientation(line_s)
                        bare_eq = re.search(
                            r"^=\s*(?P<rhs>.+)",
                            detex_line,
                            re.I,
                        )
                        cont = re.match(
                            r"^(?:and\s+)?(?P<rhs>(?:[+-]|[·•x×]\s*[+]?)?\s*"
                            r"\d+(?:\.\d+)?.*)$",
                            detex_line,
                            re.I,
                        )
                        am = re.search(
                            r"(?:\\alpha|α)\s*(?:_\{?(?P<sub>\d+)\}?)?\s*"
                            r"(?:\^\{?(?P<sup>\d+)\}?)?\s*"
                            r"(?:\((?P<lo>\d+)[^\d]+(?P<hi>\d+)[^)]*\))?\s*"
                            r"=\s*(?P<rhs>.+)",
                            line_s,
                            re.I,
                        )

                if am:
                    if pending:
                        branches.append(
                            SternEquations._finalize_branch(pending)
                        )
                    rhs = SternJsonValues.detex(am.group("rhs"))
                    pending = SternEquations._branch_from_rhs(
                        rhs,
                        sub=am.group("sub"),
                        sup=am.group("sup"),
                        lo=am.group("lo"),
                        hi=am.group("hi"),
                        orient=orient,
                        fallback_interval=interval,
                    )
                    SternEquations._attach_mean_expansion(pending, line_s)
                    if orient and SternEquations._rhs_complete(pending):
                        branches.append(
                            SternEquations._finalize_branch(pending)
                        )
                        pending = None
                elif bare_eq and (
                    pending is None or "and" in SternJsonValues.detex(line).casefold()
                ):
                    if pending and pending.get("expression"):
                        branches.append(
                            SternEquations._finalize_branch(pending)
                        )
                    rhs = bare_eq.group("rhs")
                    pending = SternEquations._branch_from_rhs(
                        rhs,
                        orient=orient,
                        fallback_interval=interval,
                    )
                    if orient:
                        branches.append(
                            SternEquations._finalize_branch(pending)
                        )
                        pending = None
                elif cont:
                    add = SternEquations._strip_orient_tail(cont.group("rhs"))
                    if pending is None:
                        pending = {
                            "expression": add,
                            "symbol": "alpha",
                        }
                        if interval:
                            pending["T_interval_C"] = list(interval)
                    else:
                        # Join split polynomial: ``25.1353`` + ``+ 0.0118t``
                        # or ``-5.40`` + ``·/x 0.0087(t-40)`` → ``+``
                        if re.match(r"^[·•x×\.]\s*", add, re.I):
                            add = re.sub(r"^[·•x×\.]\s*", "+ ", add, flags=re.I)
                        elif not re.match(r"^[+-]", add):
                            add = "+ " + add
                        pending["expression"] = (
                            f"{pending['expression']} {add}"
                        ).strip()
                    if orient:
                        pending["orientation"] = orient
                    SternEquations._attach_mean_expansion(pending, line_s)
                    if orient:
                        branches.append(
                            SternEquations._finalize_branch(pending)
                        )
                        pending = None
                elif mean_only and pending is not None:
                    prior = pending.get("mean_expansion") or {}
                    t_iv = prior.get("T_interval_C") or (
                        list(interval) if interval else None
                    )
                    if t_iv is None:
                        dm = re.search(
                            r"Delta\s*\((\d+)[^\d]+(\d+)\)",
                            str(pending.get("expression") or ""),
                            re.I,
                        )
                        if dm:
                            t_iv = [int(dm.group(1)), int(dm.group(2))]
                    mean: dict[str, Any] = {
                        "value": float(mean_only.group("v")),
                    }
                    if t_iv:
                        mean["T_interval_C"] = t_iv
                    pending["mean_expansion"] = mean
                    if orient:
                        pending["orientation"] = orient
                        branches.append(
                            SternEquations._finalize_branch(pending)
                        )
                        pending = None
                elif pending and (
                    orient
                    or re.search(
                        r"(?:\\Delta|Delta|Δ)\s*\(",
                        line_s,
                        re.I,
                    )
                    or re.match(r"^(?:\\text\{\s*)?with\b", line_s, re.I)
                ):
                    if orient:
                        pending["orientation"] = orient
                    SternEquations._attach_mean_expansion(pending, line_s)
                    if orient or pending.get("mean_expansion", {}).get("value") is not None:
                        branches.append(
                            SternEquations._finalize_branch(pending)
                        )
                        pending = None
                if im and am and am.group("lo"):
                    interval = [int(am.group("lo")), int(am.group("hi"))]
            if pending:
                branches.append(SternEquations._finalize_branch(pending))
        for lo, hi, val in trailing:
            branches.append(
                {
                    "expression": f"a = {val}",
                    "symbol": "a",
                    "sense": "mean_linear_expansion_over_interval",
                    "T_interval_C": [int(lo), int(hi)],
                    "value": float(val),
                }
            )
        if not branches:
            branches.append(
                {
                    "expression": SternJsonValues.detex(
                        re.sub(r"<[^>]+>", " ", body_html)
                    )[:500],
                    "symbol": "alpha",
                }
            )
        return branches

    @staticmethod
    def _orientation(line_s: str) -> Optional[str]:
        low = line_s.casefold()
        # OCR sometimes writes ± / \pm for ⊥ at line end
        if (
            "perp" in low
            or r"\perp" in line_s
            or "⊥" in line_s
            or "\\pm" in line_s
            or "±" in line_s
        ):
            return "perpendicular_to_optic_axis"
        if "parallel" in low or "||" in line_s or "∥" in line_s:
            return "parallel_to_optic_axis"
        return None

    @staticmethod
    def _strip_orient_tail(rhs: str) -> str:
        return re.split(
            r",?\s*(?:parallel|perpendicular|\|\||⊥|±|opt\.?|with\b)",
            rhs,
            maxsplit=1,
            flags=re.I,
        )[0].strip(" ;,")

    @staticmethod
    def _branch_from_rhs(
        rhs: str,
        *,
        sub: Optional[str] = None,
        sup: Optional[str] = None,
        lo: Optional[str] = None,
        hi: Optional[str] = None,
        orient: Optional[str] = None,
        fallback_interval: Optional[list[int]] = None,
    ) -> dict[str, Any]:
        rhs_clean = SternEquations._strip_orient_tail(rhs)
        # Keep numeric lead for ``19.2 with Delta…``
        lead = re.match(
            r"^(?P<num>[+-]?\d+(?:\.\d+)?)(?P<rest>\s+with\b.*)?$",
            rhs_clean,
            re.I,
        )
        expression = lead.group("num") if lead and lead.group("rest") else rhs_clean
        pending: dict[str, Any] = {
            "expression": expression.strip(" ;,"),
            "symbol": "alpha",
        }
        if sub:
            pending["component"] = int(sub)
        if sup:
            pending["ref_C"] = int(sup)
        if lo and hi:
            pending["T_interval_C"] = [int(lo), int(hi)]
        elif fallback_interval:
            pending["T_interval_C"] = list(fallback_interval)
        if orient:
            pending["orientation"] = orient
        if lead and lead.group("rest"):
            SternEquations._attach_mean_expansion(pending, rhs_clean)
        return pending

    @staticmethod
    def _attach_mean_expansion(pending: dict[str, Any], text: str) -> None:
        dm = re.search(
            r"(?:\\Delta|Delta|Δ)\s*\(\s*(?P<a>\d+).*?(?P<b>\d+).*?\)"
            r"(?:\s*=\s*(?P<v>[+-]?\d+(?:\.\d+)?))?",
            text,
            re.I,
        )
        if not dm:
            return
        mean = dict(pending.get("mean_expansion") or {})
        mean["T_interval_C"] = [int(dm.group("a")), int(dm.group("b"))]
        if dm.group("v") is not None:
            mean["value"] = float(dm.group("v"))
        pending["mean_expansion"] = mean

    @staticmethod
    def _rhs_complete(pending: dict[str, Any]) -> bool:
        expr = str(pending.get("expression") or "")
        # Incomplete if expression is only a bare coefficient awaiting ``+ bt``
        return bool(re.search(r"[+\-]|with|\(|t\b", expr)) or (
            pending.get("mean_expansion") is not None
        )

    @staticmethod
    def _finalize_branch(pending: dict[str, Any]) -> dict[str, Any]:
        expr = str(pending.get("expression") or "").strip()
        # Normalize OCR ``·`` joiners that stand in for ``+``
        expr = re.sub(r"\s*[·•]\s*", " + ", expr)
        expr = re.sub(r"\s+\+\s+", " + ", expr)
        pending["expression"] = expr.strip(" ;,")
        return pending
