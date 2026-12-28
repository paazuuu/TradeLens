"""データベース接続とセッション（SQLAlchemy 2.0）。

docs/development_plan.md STEP 6（Database）。既定は PostgreSQL（本番）。
DATABASE_URL 未設定時はローカル開発用に SQLite へフォールバックする。
モデルは方言非依存の型で定義し、PostgreSQL / SQLite の双方で動作する。
"""

from __future__ import annotations

import os

from sqlalchemy import create_engine, inspect
from sqlalchemy.exc import DBAPIError
from sqlalchemy.orm import DeclarativeBase, sessionmaker

# 例: postgresql+psycopg://user:pass@localhost:5432/crossborder
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./dev.db")

_connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
# pool_pre_ping: 使われない間に接続を切る DB（Neon の無料プランなど）でも、使う前に確かめてつなぎ直す。
engine = create_engine(DATABASE_URL, echo=False, future=True, connect_args=_connect_args, pool_pre_ping=True)

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)


class Base(DeclarativeBase):
    """全 ORM モデルの基底。"""


def get_session():
    """FastAPI 依存性注入用のセッションジェネレータ。"""
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


def init_db() -> None:
    """足りないテーブルと、後から加えた任意の列を作る。既存の列とデータは変更しない。"""
    from . import models  # noqa: F401  モデル登録のため

    Base.metadata.create_all(bind=engine)
    _add_missing_columns()


def _add_missing_columns() -> None:
    """以前の版で作った DB に、NULL を許す列だけを追加する。"""
    existing = {name: {column["name"] for column in inspect(engine).get_columns(name)} for name in Base.metadata.tables}
    quote = engine.dialect.identifier_preparer
    for table in Base.metadata.sorted_tables:
        for column in table.columns:
            if column.name in existing[table.name] or not column.nullable:
                continue
            kind = column.type.compile(engine.dialect)
            statement = f"ALTER TABLE {quote.format_table(table)} ADD COLUMN {quote.format_column(column)} {kind}"
            try:
                with engine.begin() as connection:
                    connection.exec_driver_sql(statement)
            except DBAPIError:
                # 複数台が同時に起動すると、先に別のプロセスが追加していることがある。
                if column.name not in {c["name"] for c in inspect(engine).get_columns(table.name)}:
                    raise
