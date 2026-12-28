"""データベース接続のテスト。"""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text

from app.db import engine


@pytest.mark.skipif(engine.dialect.name != "postgresql", reason="接続を切れるのは PostgreSQL だけ")
def test_recovers_after_the_database_drops_idle_connections(client: TestClient) -> None:
    assert client.get("/opportunities").status_code == 200

    other = create_engine(engine.url)
    with other.connect() as connection:
        dropped = connection.scalar(
            text(
                "select count(pg_terminate_backend(pid)) from pg_stat_activity"
                " where datname = current_database() and pid <> pg_backend_pid()"
            )
        )
    other.dispose()
    assert dropped

    assert client.get("/opportunities").status_code == 200
