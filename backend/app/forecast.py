"""価格・需要の外挿（Phase 2, docs/development_plan.md セクション 41・88）。

月次の履歴に「切片 + 傾き * 経過月 + 振幅 * 季節成分」を最小二乗で同時に当てはめ、先の月へ延ばす。
トレンドと季節変動を一度に推定するので、季節の上下をトレンドと取り違えたり二重に足したりしない。
履歴が REQUIRED_MONTHS に満たないときは予測しない。
"""

from __future__ import annotations

from dataclasses import dataclass

from . import seasonality
from .schemas import ForecastPoint, ForecastSeries, Season

HORIZON_MONTHS = 6
REQUIRED_MONTHS = 8


@dataclass(frozen=True)
class Observation:
    """month_index は「年 * 12 + 月 - 1」。欠けた月があっても間隔を正しく扱える。"""

    month_index: int
    value: float


def month_index(year: int, month: int) -> int:
    return year * 12 + month - 1


def month_label(index: int) -> str:
    return f"{index // 12:04d}-{index % 12 + 1:02d}"


def _solve(matrix: list[list[float]], vector: list[float]) -> list[float] | None:
    """部分ピボット付きガウス消去。解が一意に定まらなければ None。"""
    size = len(vector)
    rows = [[*row, value] for row, value in zip(matrix, vector, strict=True)]
    for col in range(size):
        pivot = max(range(col, size), key=lambda r: abs(rows[r][col]))
        if abs(rows[pivot][col]) < 1e-9:
            return None
        rows[col], rows[pivot] = rows[pivot], rows[col]
        for r in range(size):
            if r != col:
                factor = rows[r][col] / rows[col][col]
                rows[r] = [a - factor * b for a, b in zip(rows[r], rows[col], strict=True)]
    return [rows[i][size] / rows[i][i] for i in range(size)]


def extrapolate(
    history: list[Observation], season: Season, lower: float, upper: float | None = None, digits: int = 0
) -> ForecastSeries | None:
    """履歴を HORIZON_MONTHS か月先まで外挿する。値は小数 digits 桁。履歴不足や推定不能なら None。"""
    if len({obs.month_index for obs in history}) < REQUIRED_MONTHS:
        return None

    origin = history[0].month_index

    def features(index: int) -> list[float]:
        row = [1.0, float(index - origin)]
        if season in seasonality.PEAK_MONTH:
            row.append(seasonality.component(index % 12 + 1, season))
        return row

    design = [features(obs.month_index) for obs in history]
    values = [obs.value for obs in history]
    width = len(design[0])
    normal = [[sum(row[i] * row[j] for row in design) for j in range(width)] for i in range(width)]
    moment = [sum(row[i] * value for row, value in zip(design, values, strict=True)) for i in range(width)]
    coefficients = _solve(normal, moment)
    if coefficients is None:
        return None

    def predict(index: int) -> float:
        return sum(c * f for c, f in zip(coefficients, features(index), strict=True))

    mean = sum(values) / len(values)
    total = sum((value - mean) ** 2 for value in values)
    residual = sum((obs.value - predict(obs.month_index)) ** 2 for obs in history)
    # 値が一定の系列は直線で完全に説明できる。
    r_squared = 1 - residual / total if total > 1e-9 else 1.0

    points = []
    last = history[-1].month_index
    for index in range(last + 1, last + HORIZON_MONTHS + 1):
        value = max(lower, round(predict(index), digits))
        points.append(ForecastPoint(date=month_label(index), value=value if upper is None else min(upper, value)))

    return ForecastSeries(
        points=points,
        slope_per_month=round(coefficients[1], 2),
        fit=max(0, min(100, round(r_squared * 100))),
    )
