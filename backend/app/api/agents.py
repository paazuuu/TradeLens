"""AI エージェント（STEP 7-8）。Claude の利用には料金がかかるため、ログインユーザーに回数を限って許す。"""

from __future__ import annotations

from fastapi import APIRouter

from ..agents import category_agent, llm, product_discovery
from ..agents.schemas import CategoryTree, DecomposeRequest, DiscoveryRequest, DiscoveryResponse
from ..models import User
from .deps import OptionalUser, RateLimiter

router = APIRouter(tags=["agents"])

_ai_requests = RateLimiter(limit=30, window_seconds=60 * 60)


def _may_use_ai(user: User | None) -> bool:
    if user is None or not llm.is_configured():
        return False
    _ai_requests.check(user.id)
    return True


@router.post("/categories/decompose")
def post_decompose(req: DecomposeRequest, user: OptionalUser) -> CategoryTree:
    return category_agent.decompose_category(req.category, use_ai=_may_use_ai(user))


@router.post("/discovery")
def post_discovery(req: DiscoveryRequest, user: OptionalUser) -> DiscoveryResponse:
    candidates, source = product_discovery.discover_products(req.query, req.limit, use_ai=_may_use_ai(user))
    return DiscoveryResponse(query=req.query, candidates=candidates, source=source)
