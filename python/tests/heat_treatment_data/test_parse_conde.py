"""Conde 2014 OCR → solution-property-correlation fixtures."""

from __future__ import annotations

from pathlib import Path

from heat_treatment_data.parse_conde import parse_conde_ocr
from heat_treatment_data.parse_conde_common import collapse_conde_spaces, spaced_floats


def test_collapse_conde_spaces_keeps_adjacent_decimals_apart() -> None:
    assert spaced_floats(r"\varrho_1 0.540 966 0.836 014") == [
        1.0,
        0.540966,
        0.836014,
    ]
    assert spaced_floats(
        "LiCl - H2O 2.757 115 -12.011 299 14.751 818 2.443 204 -3.147 739"
    )[1:] == [2.757115, -12.011299, 14.751818, 2.443204, -3.147739]
    assert collapse_conde_spaces("5 -723 692.261 863 2").endswith("-723692.2618632")


def test_parse_conde_ocr_promotes_ten_correlations(tmp_path: Path) -> None:
    ocr = tmp_path / "ocr"
    ocr.mkdir()
    (ocr / "page-0011.txt").write_text(
        "\n".join(
            [
                r"\varrho_0 1.0 1.0",
                r"\varrho_1 0.540 966 0.836 014",
                r"\varrho_2 -0.303 792 -0.436 300",
                r"\varrho_3 0.100 791 0.105 642",
                "0 1.993 771 843 0",
                "1 1.098 521 160 4",
                "2 -0.509 449 299 6",
                "3 -1.761 912 427 0",
                "4 -45.900 548 026 7",
                "5 -723 692.261 863 2",
            ]
        )
        + "\n",
        encoding="utf-8",
    )
    (ocr / "page-0012.txt").write_text(
        "LiCl - H2O 2.757 115 -12.011 299 14.751 818 2.443 204 -3.147 739\n"
        "CaCl2 - H2O 2.330 67 -10.787 79 13.566 11 1.950 17 -1.779 90\n",
        encoding="utf-8",
    )
    (ocr / "page-0013.txt").write_text(
        r"zeta \equiv \frac{\xi}{(1 - \xi)^{\frac{1}{0.6}}}" + "\n"
        "sigma_0 = 235.8 mN.m-1, b = -0.625 and mu = 1.256\n",
        encoding="utf-8",
    )
    (ocr / "page-0014.txt").write_text(
        "\n".join(
            [
                r"\eta_1 0.090 481 -0.169 310",
                r"\eta_2 1.390 262 0.817 350",
                r"\eta_3 0.675 875 0.574 230",
                r"\eta_4 -0.583 517 0.398 750",
            ]
        )
        + "\n",
        encoding="utf-8",
    )
    (ocr / "page-0016.txt").write_text(
        "alpha0 10.8958 \\times 10^{-3} 5.9473 \\times 10^{-3}\n"
        "alpha1 -11.7882 \\times 10^{-3} -1.3988 \\times 10^{-3}\n"
        "lambda0 is 0.208 496, lambda1 is 1.747 278\n",
        encoding="utf-8",
    )
    (ocr / "page-0017.txt").write_text(
        "Cp_{sol}(T, \\xi) = Cp_{H_2O}(T) \\times (1 - f_1(\\xi) \\times f_2(T))\n",
        encoding="utf-8",
    )
    (ocr / "page-0018.txt").write_text(
        "LiCl-H2O 1.439 80 -1.243 17 -0.120 70 0.128 25 0.629 34 "
        "58.522 5 -105.634 3 47.794 8\n"
        "CaCl2-H2O 1.637 99 -1.690 02 1.051 24 0.0 0.0 "
        "58.522 5 -105.634 3 47.794 8\n",
        encoding="utf-8",
    )

    docs = parse_conde_ocr(ocr)
    assert len(docs) == 10
    dens = next(d for d in docs if d["id"] == "conde-cacl2-density")
    assert dens["coefficients"]["rho"] == [1.0, 0.836014, -0.4363, 0.105642]
    assert dens["basis"]["ref"] == "Conde2014"
    assert dens["confidence"] == "fitted"
    sigma = next(d for d in docs if d["id"] == "conde-licl-surface-tension")
    assert sigma["coefficients"]["sigma3"] == 14.751818
