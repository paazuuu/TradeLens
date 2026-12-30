"""FastAPI アプリの組み立て。エンドポイントは app/api/ の各ルーターにある。"""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.routing import APIRoute

from . import scheduler
from .api import agents, auth, catalog, ops, trades, workspace
from .api.deps import require_access
from .config import config
from .db import SessionLocal, init_db
from .seed import seed_demo_data


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    init_db()
    if config.seed_demo_data:
        with SessionLocal() as session:
            seed_demo_data(session)
    scheduler.start_scheduler()
    try:
        yield
    finally:
        scheduler.stop_scheduler()


def _operation_id(route: APIRoute) -> str:
    return route.name


app = FastAPI(
    title="TradeLens API",
    description="日中越境商品リサーチのバックエンド。",
    version="1.0.0",
    lifespan=lifespan,
    generate_unique_id_function=_operation_id,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(config.cors_origins),
    allow_methods=["*"],
    allow_headers=["*"],
)
for module in (workspace, trades, catalog, agents):
    app.include_router(module.router, dependencies=[Depends(require_access)])
# 認証は入口なので常に開いておき、運用 API は OPS_TOKEN で守る。
for module in (auth, ops):
    app.include_router(module.router)


@app.get("/health", tags=["ops"])
def health() -> dict[str, str]:
    return {"status": "ok"}
