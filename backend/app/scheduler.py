"""簡易スケジューラ（STEP 17）。API のプロセス内で、定期監視と為替の更新を実行する。

  MONITOR_INTERVAL_SECONDS  ウォッチリストの監視（既定 0 = 無効）
  EXCHANGE_RATE_SOURCE      "ecb" なら起動直後と 6 時間ごとに参考レートを更新する

API を複数台で動かす場合の監視は、二重通知を避けるため cron 等から 1 か所だけで呼ぶ。
為替の更新は同じ日付なら書き込まないため、複数台で動いても問題ない。
"""

from __future__ import annotations

import logging
import threading
from collections.abc import Callable
from typing import Any

from sqlalchemy.orm import Session

from . import exchange_rates
from .config import config
from .db import SessionLocal
from .monitoring import run_monitoring

logger = logging.getLogger("tradelens.scheduler")

_EXCHANGE_RATE_INTERVAL_SECONDS = 6 * 60 * 60


class _Job(threading.Thread):
    """work を一定間隔で繰り返す。失敗しても次の回を続ける。"""

    def __init__(self, name: str, interval: float, work: Callable[[Session], Any], *, run_now: bool = False) -> None:
        super().__init__(name=f"tradelens-{name}", daemon=True)
        self._interval = interval
        self._work = work
        self._first_delay = 0 if run_now else interval
        self._stopped = threading.Event()

    def run(self) -> None:
        delay = self._first_delay
        while not self._stopped.wait(delay):
            try:
                with SessionLocal() as session:
                    logger.info("%s: %s", self.name, self._work(session))
            except Exception:
                logger.exception("%s failed", self.name)
            delay = self._interval

    def stop(self) -> None:
        self._stopped.set()


_jobs: list[_Job] = []


def start_scheduler() -> None:
    if config.monitor_interval_seconds > 0:
        _jobs.append(_Job("monitoring", config.monitor_interval_seconds, run_monitoring))
    if config.exchange_rate_source == "ecb":
        _jobs.append(_Job("exchange-rate", _EXCHANGE_RATE_INTERVAL_SECONDS, exchange_rates.refresh, run_now=True))
    for job in _jobs:
        job.start()


def stop_scheduler() -> None:
    while _jobs:
        _jobs.pop().stop()
