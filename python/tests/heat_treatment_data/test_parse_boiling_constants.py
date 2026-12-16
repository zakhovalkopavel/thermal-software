"""B1/B2 boiling-window constants parsed from draft OCR (with LaTeX)."""

from __future__ import annotations

from pathlib import Path

from heat_treatment_data.parse_boiling_constants import parse_boiling_constants
from heat_treatment_data.parse_kobasko_params import table_to_json
from references import RefKey

_KUT = {
    287: r"""
R = \beta_* \sqrt{\lambda \Delta T t / (r \rho'')}. \quad (21.3.11)
t_0 = \frac{r \rho''}{\lambda \Delta T} \left( \frac{R_0}{\beta_*} \right)^2. \quad (21.3.12)
Коэффициент \beta_* зависит от угла смачиваемости поверхности нагрева и для обычных пар стенка - жидкость равен примерно 3,5. Время формирования пузыря
286
""",
    292: r"""
Связь между коэффициентом теплоотдачи и плотностью теплового потока хорошо аппроксимируется логарифмической прямой с показателем степени q от 0,6 до 0,7. Для массовых расчетов можно принять, как предложил Д. А. Лабунцов,
\alpha \sim q^{2/3}. \quad (21.5.1)
\alpha \sim \Delta T^2. \quad (21.5.2)
291
""",
    297: r"""
По оси ординат отложена величина \alpha_* = \alpha/q^{0,7}, по оси абсцисс - плотность теплового потока.
296
""",
    299: r"""
где значение \beta лежит в пределах между 0,436 и 0,690.
\alpha_{\text{сум}} = \alpha_{\text{н}} + \alpha_{\text{п}}. \quad (21.7.6)
\alpha_x = \beta \lambda'' \sqrt[3]{\frac{\varphi r'' g (\rho' - \rho'')}{\mu'' q x}}. \quad (21.7.8)
Коэффициент \beta_1 для предельных режимов имеет значения соответственно 0,500 и 0,705. Средний коэффициент теплоотдачи
\alpha_x = \beta_1 \sqrt[4]{\frac{\lambda''^* \varphi r'' g (\rho' - \rho'')}{\mu'' \Delta T x (1 + \psi)}}, \quad (21.7.13)
\bar{\alpha} = \frac{4}{3} \beta_1 \sqrt[4]{\frac{\lambda''^* \varphi r'' g (\rho' - \rho'')}{\mu'' \Delta T L (1 + \psi)}}. \quad (21.7.14)
В случае горизонтального цилиндра средний коэффициент теплоотдачи примерно на 20% меньше, т. е. множитель пропорциональности при корне лежит в пределах от 0,53 до 0,72.
298
""",
    307: r"""
q_{кр} = kr \sqrt{\rho'' / \sqrt[4]{g\sigma (\rho' - \rho'')}}, \quad (22.2.5)
k \approx \pi / 24 \approx 0,13. \quad (22.2.7)
На рис. 22.2 приведена зависимость q_{кр} от давления для кипящей воды, рассчитанная по формуле (22.2.5) при k = 0,14.
306
""",
}

_MIK = {
    112: r"""
Для воды при атмосферном давлении первая критическая плотность теплового потока составляет q_{кр 1} \approx 1,2 \cdot 10^6 Вт/м2; соответствующее критическое значение температурного напора \Delta t_{кр 1} = 25:35^\circ\text{C}.
112
""",
    129: r"""
\alpha = \frac{3,4p_s^{0,18}}{1 - 0,0045 p_s} q^{2/3}, \quad (4-11)
где p_s - бар; q - Вт/м2. Формула применима в диапазоне давлений от 1 до 200 бар.
129
""",
    134: r"""
\bar{r} = 0,62 \sqrt{\frac{\chi}{D}} \quad (4-13)
134
""",
    136: r"""
\Delta t_{kp,2} = c\Delta t_n, \quad (4-15)
q_{ph,2} = a\Delta t_{ph,2} \quad (4-16)
где коэффициент с обычно лежит в пределах 0,8-1,0.
136
""",
}


def _write_job(root: Path, pages: dict[int, str]) -> Path:
    ocr = root / "ocr"
    ocr.mkdir(parents=True)
    for page, body in pages.items():
        (ocr / f"page-{page:04d}.txt").write_text(body, encoding="utf-8")
    return ocr


def test_boiling_constants_include_ocr_latex(tmp_path: Path) -> None:
    kut = _write_job(tmp_path / "kut", _KUT)
    mik = _write_job(tmp_path / "mik", _MIK)
    docs = {d["id"]: d for d in (table_to_json(t) for t in parse_boiling_constants(kut, mik))}
    assert docs["nucleate_boiling_exponent"]["equations"][0] == {
        "id": "21.5.1",
        "latex": r"\alpha \sim q^{2/3}",
    }
    assert docs["nucleate_boiling_water"]["equations"][0]["id"] == "4-11"
    assert "q^{2/3}" in docs["nucleate_boiling_water"]["equations"][0]["latex"]
    assert docs["critical_heat_flux_k"]["equations"][0]["id"] == "22.2.5"
    assert docs["film_boiling_bromley"]["equations"][0]["id"] == "4-13"
    assert docs["bubble_growth_beta"]["equations"][0]["id"] == "21.3.11"
    for doc in docs.values():
        assert doc["basis"]["ref"] in {
            RefKey.Kutateladze1979.value,
            RefKey.Mikheev1977.value,
        }
        assert doc.get("equations")


def test_critical_and_nucleate_values(tmp_path: Path) -> None:
    kut = _write_job(tmp_path / "kut", _KUT)
    mik = _write_job(tmp_path / "mik", _MIK)
    docs = {d["id"]: d for d in (table_to_json(t) for t in parse_boiling_constants(kut, mik))}
    by_role = {r["role"]: r["k"] for r in docs["critical_heat_flux_k"]["rows"]}
    assert by_role["kutateladzeRecommended"] == 0.14
    assert by_role["zuberApprox"] == 0.13
    water = docs["nucleate_boiling_water"]["rows"][0]
    assert water["prefactor"] == 3.4
    assert docs["film_boiling_bromley"]["rows"][0]["coefficient"] == 0.62
    assert docs["bubble_growth_beta"]["rows"][0]["betaStar"] == 3.5
