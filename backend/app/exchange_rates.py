"""人民元→円の参考レートを取得して保存する。

取得元は Frankfurter（https://frankfurter.dev、キー不要）が配信する欧州中央銀行（ECB）の参考レート。
平日に 1 日 1 回公表される基準値で、実際の両替・決済のレートではない。
取得できないときは何も書き込まず、最後に保存したレートを使い続ける。
"""

from __future__ import annotations

import logging
from datetime import UTC, date, datetime, time, timedelta

import httpx
from pydantic import BaseModel, Field, ValidationError
from sqlalchemy.orm import Session

from .ingest import record_exchange_rate
from .repository import load_exchange_rate
from .schemas import ExchangeRateInfo

logger = logging.getLogger("tradelens.fx")

ECB_RATE_URL = "https://api.frankfurter.dev/v2/providers/ecb/rate/cny/jpy"


class ExchangeRateError(RuntimeError):
    """参考レートを取得できなかった。"""


class _EcbRate(BaseModel):
    date: date
    rate: float = Field(gt=0, le=1000)


def fetch_ecb_rate() -> _EcbRate:
    try:
        response = httpx.get(ECB_RATE_URL, timeout=15.0)
        response.raise_for_status()
        rate = _EcbRate.model_validate(response.json())
    except (httpx.HTTPError, ValidationError, ValueError) as error:
        raise ExchangeRateError(f"could not fetch the reference rate: {type(error).__name__}") from error
    if rate.date > datetime.now(UTC).date() + timedelta(days=1):
        raise ExchangeRateError("the reference rate is dated in the future")
    return rate


def refresh(session: Session) -> ExchangeRateInfo:
    """最新の参考レートを保存する。すでに同じ日付のレートを使っていれば何も書き込まない。"""
    fetched = fetch_ecb_rate()
    current = load_exchange_rate(session)
    if (current.source, current.as_of, current.rate) != ("ecb", fetched.date, fetched.rate):
        as_of = datetime.combine(fetched.date, time(), tzinfo=UTC)
        record_exchange_rate(session, fetched.rate, source="ecb", as_of=as_of)
        logger.info("CNY/JPY is now %s (ECB, %s)", fetched.rate, fetched.date)
    return load_exchange_rate(session)
