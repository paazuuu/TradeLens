"""Claude 呼び出しの共通処理。出力は Pydantic モデルで受け取る（structured outputs）。

使えない・失敗したときは LlmUnavailable を送出し、呼び出し側がルールベースへ切り替える。
"""

from __future__ import annotations

import logging
import os
from functools import lru_cache

import anthropic
from pydantic import BaseModel, ValidationError

from ..config import config

logger = logging.getLogger("tradelens.llm")

_TIMEOUT_SECONDS = 60.0
_MAX_TOKENS = 16_000


class LlmUnavailable(RuntimeError):
    """LLM の結果を使えない。理由は送出時にログへ残している。"""


def is_configured() -> bool:
    return bool(os.getenv("ANTHROPIC_API_KEY") or os.getenv("ANTHROPIC_AUTH_TOKEN"))


@lru_cache(maxsize=1)
def _client() -> anthropic.Anthropic:
    return anthropic.Anthropic(timeout=_TIMEOUT_SECONDS, max_retries=1)


def generate[Output: BaseModel](output_type: type[Output], *, system: str, prompt: str) -> Output:
    """1 往復で output_type のデータを生成する。"""
    if not is_configured():
        raise LlmUnavailable("no credentials")
    try:
        response = _client().beta.messages.parse(
            model=config.llm_model,
            max_tokens=_MAX_TOKENS,
            # 短い列挙タスクなので思考は最小限でよい。
            output_config={"effort": "low"},
            system=system,
            messages=[{"role": "user", "content": prompt}],
            output_format=output_type,
            # 安全分類器の誤検知で断られた場合、サーバー側で代替モデルが引き継ぐ。
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
        )
    except anthropic.APIStatusError as error:
        logger.warning("Claude returned HTTP %s (request %s)", error.status_code, error.request_id)
        raise LlmUnavailable("api error") from error
    except anthropic.APIConnectionError as error:
        logger.warning("could not reach Claude: %s", type(error).__name__)
        raise LlmUnavailable("connection error") from error
    except ValidationError as error:
        logger.warning("Claude's output did not match %s", output_type.__name__)
        raise LlmUnavailable("invalid output") from error

    if response.stop_reason != "end_turn" or response.parsed_output is None:
        logger.warning("Claude stopped without usable output: %s", response.stop_reason)
        raise LlmUnavailable(f"stopped: {response.stop_reason}")
    return response.parsed_output
