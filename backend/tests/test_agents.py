from __future__ import annotations

import json

import anthropic
import httpx2
import pytest

from app.agents import category_agent, llm
from app.api import agents as agents_api
from app.api.deps import RateLimiter

BODY = {"category": "化粧品"}


@pytest.fixture
def claude(monkeypatch):
    """実際の SDK を通し、HTTP の応答だけを差し替える。送信内容は requests に残る。"""
    category_agent._decompose_with_ai.cache_clear()
    monkeypatch.setenv("ANTHROPIC_API_KEY", "test")
    state = {"requests": [], "stop_reason": "end_turn", "status": 200, "text": None}
    tree = {"sub_categories": [{"name": "スキンケア", "product_types": ["美容液", "化粧水"]}]}

    def handler(request):
        state["requests"].append((request.headers, json.loads(request.content)))
        if state["status"] != 200:
            return httpx2.Response(state["status"], json={"type": "error", "error": {"type": "x", "message": "x"}})
        text = state["text"] if state["text"] is not None else json.dumps(tree, ensure_ascii=False)
        return httpx2.Response(
            200,
            json={
                "id": "msg_1",
                "type": "message",
                "role": "assistant",
                "model": "claude-opus-5-6",
                "content": [{"type": "text", "text": text}],
                "stop_reason": state["stop_reason"],
                "stop_sequence": None,
                "usage": {"input_tokens": 1, "output_tokens": 1},
            },
        )

    http_client = httpx2.Client(transport=httpx2.MockTransport(handler))
    client = anthropic.Anthropic(api_key="test", max_retries=0, http_client=http_client)
    monkeypatch.setattr(llm, "_client", lambda: client)
    return state


def test_signed_in_users_get_ai_results_once_per_category(client, sign_up, claude):
    headers = sign_up()
    first = client.post("/categories/decompose", json=BODY, headers=headers).json()
    assert first["source"] == "ai"
    assert first["subCategories"] == [{"name": "スキンケア", "productTypes": ["美容液", "化粧水"]}]
    client.post("/categories/decompose", json=BODY, headers=headers)
    assert len(claude["requests"]) == 1

    request_headers, request = claude["requests"][0]
    assert request["model"] == "claude-opus-5-6"
    assert request["output_config"]["format"]["type"] == "json_schema"
    assert request["output_config"]["effort"] == "low"
    assert request["fallbacks"] == "default" and "server-side-fallback" in request_headers["anthropic-beta"]


def test_anonymous_requests_never_spend_tokens(client, claude):
    assert client.post("/categories/decompose", json=BODY).json()["source"] == "rule"
    assert client.post("/discovery", json={"query": "ランタン"}).json()["source"] == "rule"
    assert claude["requests"] == []


@pytest.mark.parametrize(
    "failure",
    [
        {"status": 500},
        {"stop_reason": "refusal"},
        {"stop_reason": "schema_enforcement_failed"},
        {"stop_reason": "max_tokens", "text": '{"sub_cat'},
        {"text": '{"sub_categories": []}'},
    ],
)
def test_falls_back_to_rules_and_retries_later(client, sign_up, claude, failure):
    headers = sign_up()
    claude.update(failure)
    assert client.post("/categories/decompose", json=BODY, headers=headers).json()["source"] == "rule"
    claude.update({"status": 200, "stop_reason": "end_turn", "text": None})
    assert client.post("/categories/decompose", json=BODY, headers=headers).json()["source"] == "ai"


def test_ai_usage_is_limited_per_user(client, sign_up, claude, monkeypatch):
    monkeypatch.setattr(agents_api, "_ai_requests", RateLimiter(limit=1, window_seconds=60))
    alice, bob = sign_up("a@example.com"), sign_up("b@example.com")
    assert client.post("/categories/decompose", json=BODY, headers=alice).status_code == 200
    assert client.post("/categories/decompose", json=BODY, headers=alice).status_code == 429
    assert client.post("/categories/decompose", json=BODY, headers=bob).status_code == 200


def test_matching_combines_signals(client):
    names = {"japanName": "折りたたみLEDランタン", "chinaName": "折りたたみLEDランタン"}
    by_name = client.post("/matching", json=names).json()
    with_model = client.post("/matching", json={**names, "japanModel": "LN-1", "chinaModel": "LN-1"}).json()
    unrelated = client.post("/matching", json={"japanName": "テント", "chinaName": "包丁セット"}).json()
    assert by_name["matchType"] == "EXACT" and unrelated["matchType"] == "UNMATCHED"
    assert unrelated["confidence"] < by_name["confidence"] < with_model["confidence"]
