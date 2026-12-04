"""
NSRDS-21 Arrhenius row matching via title aliases.
"""
from __future__ import annotations

from pathlib import Path

from decomposition_estimation.nsrds21_table import Nsrds21Table


def test_match_parenthetical_alias(tmp_path: Path) -> None:
    path = tmp_path / "nsrds21-arrhenius.json"
    path.write_text(
        """
{
  "ref": "NSRDS21",
  "entries": [
    {
      "reactionId": "chloroethane-p0085",
      "name": "Chloroethane (ethyl chloride)",
      "log10A_s": 13.5,
      "E_kcal_mol": 56.0,
      "page": 65
    }
  ]
}
""",
        encoding="utf-8",
    )
    table = Nsrds21Table(path)
    hits = table.match_compound(
        compound_id="chloroethane",
        names=["chloroethane"],
    )
    assert len(hits) == 1
    assert hits[0].reaction_id == "chloroethane-p0085"

    hits2 = table.match_compound(
        compound_id="x",
        names=["ethyl chloride"],
    )
    assert len(hits2) == 1
