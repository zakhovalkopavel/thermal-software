"""Classify and assemble Stern OCR HTML blocks into structured salt content.

Preserves every non-skipped Surya block (narrative, density, liquid-density fit,
transitions, thermodynamic data, decomposition K(T) table) so salt JSONs are not
truncated to a single linearized string + equilibrium points.

Refs:
  [77] SternNSRDS7
  [78] SternNSRDS30
"""

from __future__ import annotations

import re
from typing import Any, Optional

from stern_nsrds.stern_json_values import SternJsonValues

_DECOMP = re.compile(r"^Decomposition\s+of\s+(.+)$", re.I)
_DENSITY = re.compile(r"^Density\s+of\b", re.I)
_TRANS = re.compile(r"^Transitions\s+of\b", re.I)
_THERMO = re.compile(r"^Thermodynamic\s+data\b", re.I)
_FIT_INTRO = re.compile(r"liquid\s+data\s+are\s+fitted", re.I)
_FIT_EQ = re.compile(r"^d\s*=", re.I)
_DELTA_H = re.compile(r"^\\?Delta\s*H|^ΔH", re.I)
_PAGE_ONLY = re.compile(r"^\d{1,3}$")
_REACTIONISH = re.compile(
    r"=.+\+.+|\\text\{.*CO|\\text\{.*SO",
    re.I,
)


class SternBlockRoles:
    """Static helpers for role labels and structured ``ocr_blocks`` lists."""

    @staticmethod
    def classify(
        plain: str,
        html: str,
        *,
        pending_role: Optional[str] = None,
    ) -> tuple[str, Optional[str]]:
        """Return ``(role, new_pending_role)``.

        ``pending_role`` carries a caption (transitions / thermo) onto the next
        table when the caption is a separate block.
        """
        plain_s = plain.strip()
        is_table = "<table" in html.casefold()

        if _PAGE_ONLY.match(plain_s):
            return "page_marker", pending_role

        if _DECOMP.match(plain_s) and len(plain_s) < 80:
            return "decomposition_heading", None

        if _DENSITY.match(plain_s):
            return ("density_table" if is_table else "density_heading"), (
                None if is_table else "density_table"
            )

        if _TRANS.match(plain_s):
            return ("transitions_table" if is_table else "transitions_heading"), (
                None if is_table else "transitions_table"
            )

        if _THERMO.match(plain_s):
            return (
                "thermodynamic_data_table" if is_table else "thermodynamic_data_heading"
            ), (None if is_table else "thermodynamic_data_table")

        if _FIT_INTRO.search(plain_s):
            return "density_fit_intro", "density_fit"

        if _FIT_EQ.match(plain_s) or (
            pending_role == "density_fit" and "10^{-3}" in plain_s.replace(" ", "")
        ):
            return "density_fit", None

        if _DELTA_H.match(plain_s) and len(plain_s) < 120:
            return "delta_H", pending_role

        if is_table and pending_role:
            return pending_role, None

        if is_table and "log" in plain_s.casefold() and re.search(
            r"\b\d{3}(?:\.\d+)?\b", plain_s
        ):
            return "equilibrium_table", None

        if is_table:
            return "table", None

        if _REACTIONISH.search(plain_s) and len(plain_s) < 200:
            return "reaction", pending_role

        if pending_role == "density_fit":
            return "density_fit", None

        return "narrative", pending_role

    @staticmethod
    def assemble(
        parts: list[tuple[int, str]],
        *,
        html_to_text,
        table_rows,
    ) -> list[dict[str, Any]]:
        """Build ordered ``ocr_blocks`` with roles, text, optional table rows."""
        out: list[dict[str, Any]] = []
        pending: Optional[str] = None
        for pdf_page, html in parts:
            plain = html_to_text(html).strip()
            role, pending = SternBlockRoles.classify(
                plain, html, pending_role=pending
            )
            entry: dict[str, Any] = {
                "role": role,
                "pdf_page": pdf_page,
                "html": html,
                "text": SternJsonValues.detex(plain),
            }
            if "<table" in html.casefold():
                rows = table_rows(html)
                if rows:
                    entry["rows"] = SternJsonValues.rows(rows)
            out.append(SternJsonValues.normalize_block(entry))
        return out

    @staticmethod
    def first_text(blocks: list[dict[str, Any]], role: str) -> Optional[str]:
        for b in blocks:
            if b.get("role") == role and b.get("text"):
                return str(b["text"])
        return None

    @staticmethod
    def blocks_with_role(
        blocks: list[dict[str, Any]], *roles: str
    ) -> list[dict[str, Any]]:
        want = set(roles)
        return [b for b in blocks if b.get("role") in want]
