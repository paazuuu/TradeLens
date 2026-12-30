"""ORM モデル（docs/development_plan.md セクション 73 の初期テーブル）。

方言非依存の型のみを使用し、PostgreSQL と SQLite の双方で動作する。
外部ソース由来のデータには source / source_url / retrieved_at を持たせ、
AI 生成値と取得値を区別できるようにする（原則: セクション 94）。
"""

from __future__ import annotations

from datetime import UTC, date, datetime

from sqlalchemy import JSON, BigInteger, Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


def _now() -> datetime:
    return datetime.now(UTC)


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, nullable=False)


class User(Base, TimestampMixin):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    email: Mapped[str] = mapped_column(String(320), unique=True, nullable=False)
    display_name: Mapped[str | None] = mapped_column(String(200))
    # PBKDF2 ハッシュ（"pbkdf2_sha256$iterations$salt$hash"）。認証（STEP 19）。
    password_hash: Mapped[str | None] = mapped_column(String(255))


class Category(Base, TimestampMixin):
    __tablename__ = "categories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    parent_id: Mapped[int | None] = mapped_column(ForeignKey("categories.id"))

    products: Mapped[list[Product]] = relationship(back_populates="category")


class Product(Base, TimestampMixin):
    __tablename__ = "products"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(400), nullable=False)
    brand: Mapped[str] = mapped_column(String(200), nullable=False)
    category_id: Mapped[int | None] = mapped_column(ForeignKey("categories.id"))
    sub_category: Mapped[str] = mapped_column(String(200), nullable=False)
    model: Mapped[str] = mapped_column(String(200), nullable=False)
    size_tier: Mapped[str] = mapped_column(String(2), nullable=False)  # S / M / L
    # 旧版が使っていた列。方向とスコアは計算条件で変わるため読み取り時に算出し、ここは参照しない。
    best_direction: Mapped[str] = mapped_column(String(16), nullable=False, default="")
    seasonality: Mapped[str] = mapped_column(String(16), nullable=False)
    risk: Mapped[str] = mapped_column(String(16), nullable=False)
    match_type: Mapped[str] = mapped_column(String(24), nullable=False)
    match_confidence: Mapped[int] = mapped_column(Integer, nullable=False)
    score: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    image_url: Mapped[str | None] = mapped_column(String(1000))
    # データ品質メタ（セクション 94）。
    source: Mapped[str | None] = mapped_column(String(200))
    source_url: Mapped[str | None] = mapped_column(String(1000))
    retrieved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    category: Mapped[Category | None] = relationship(back_populates="products")
    market_prices: Mapped[list[MarketPrice]] = relationship(back_populates="product", cascade="all, delete-orphan")


class MarketPrice(Base):
    __tablename__ = "market_prices"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    product_id: Mapped[str] = mapped_column(ForeignKey("products.id"), nullable=False, index=True)
    market: Mapped[str] = mapped_column(String(2), nullable=False)  # JP / CN
    # 正規化後（円建て）と原価。
    normalized_price: Mapped[int] = mapped_column(Integer, nullable=False)
    original_price: Mapped[float | None] = mapped_column(Float)
    currency: Mapped[str] = mapped_column(String(8), nullable=False, default="JPY")
    competitors: Mapped[int | None] = mapped_column(Integer)
    demand_index: Mapped[int | None] = mapped_column(Integer)
    review_count: Mapped[int | None] = mapped_column(Integer)
    source: Mapped[str | None] = mapped_column(String(200))
    source_url: Mapped[str | None] = mapped_column(String(1000))
    checked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, nullable=False)

    product: Mapped[Product] = relationship(back_populates="market_prices")


class PriceHistory(Base):
    """価格・需要の月次時系列（Phase 2, セクション 41・47）。

    market_prices が現在値、本テーブルが履歴を持つ。取込・監視のたびに 1 点追加する。
    recorded_at は当該月の代表日時（1 日）。
    """

    __tablename__ = "price_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    product_id: Mapped[str] = mapped_column(ForeignKey("products.id"), nullable=False, index=True)
    market: Mapped[str] = mapped_column(String(2), nullable=False)  # JP / CN
    price: Mapped[int] = mapped_column(Integer, nullable=False)  # 記録した時点のレートでの円
    # 現地通貨での価格。この列ができる前に記録した行では None。
    original_price: Mapped[float | None] = mapped_column(Float)
    currency: Mapped[str | None] = mapped_column(String(8))
    demand_index: Mapped[int | None] = mapped_column(Integer)
    source: Mapped[str | None] = mapped_column(String(200))
    recorded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, nullable=False)


class ExchangeRate(Base):
    __tablename__ = "exchange_rates"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    base_currency: Mapped[str] = mapped_column(String(8), nullable=False)  # CNY
    quote_currency: Mapped[str] = mapped_column(String(8), nullable=False)  # JPY
    rate: Mapped[float] = mapped_column(Float, nullable=False)
    kind: Mapped[str] = mapped_column(String(16), nullable=False, default="manual")  # ecb / manual / default
    checked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, nullable=False)


class CostRule(Base, TimestampMixin):
    __tablename__ = "cost_rules"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"))
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    size_tier: Mapped[str | None] = mapped_column(String(2))  # 適用サイズ帯（null=共通）
    intl_shipping: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    domestic_shipping: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    import_tax_rate: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    platform_fee_rate: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    other_rate: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    packaging: Mapped[int] = mapped_column(Integer, nullable=False, default=0)


class ResearchJob(Base):
    __tablename__ = "research_jobs"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"))
    category: Mapped[str] = mapped_column(String(200), nullable=False)
    options: Mapped[dict | None] = mapped_column(JSON)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="pending")
    products_analyzed: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    opportunities_found: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    jp_to_cn: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    cn_to_jp: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, nullable=False)


class Watchlist(Base, TimestampMixin):
    __tablename__ = "watchlists"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), index=True)
    kind: Mapped[str] = mapped_column(String(16), nullable=False)  # category / product
    value: Mapped[str] = mapped_column(String(400), nullable=False)  # カテゴリー名 / product_id
    monitor_frequency: Mapped[str] = mapped_column(String(16), nullable=False, default="weekly")


class Trade(Base, TimestampMixin):
    """実際の仕入れと販売。planned_* は記録した時点の予測で、後から計算し直さない。"""

    __tablename__ = "trades"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), nullable=False, index=True)
    product_id: Mapped[str] = mapped_column(ForeignKey("products.id"), nullable=False)
    direction: Mapped[str] = mapped_column(String(16), nullable=False)
    purchased_on: Mapped[date] = mapped_column(Date, nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    unit_cost: Mapped[float] = mapped_column(Float, nullable=False)  # 仕入れた国の通貨
    exchange_rate: Mapped[float] = mapped_column(Float, nullable=False)  # 1 元あたりの円
    sold_quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    sales_total: Mapped[float] = mapped_column(Float, nullable=False)  # 売った国の通貨
    costs_total: Mapped[int | None] = mapped_column(BigInteger)  # 円。None は未入力
    closed: Mapped[bool] = mapped_column(Boolean, nullable=False)
    note: Mapped[str] = mapped_column(String(500), nullable=False)
    planned_sell_price: Mapped[int] = mapped_column(Integer, nullable=False)
    planned_purchase_price: Mapped[int] = mapped_column(Integer, nullable=False)
    planned_costs: Mapped[int] = mapped_column(Integer, nullable=False)
    planned_score: Mapped[int] = mapped_column(Integer, nullable=False)
    planned_verdict: Mapped[str] = mapped_column(String(16), nullable=False)


class UserSetting(Base):
    """ユーザーごとの計算条件（UI-012）。None の項目は標準値に従う。率はパーセント。"""

    __tablename__ = "user_settings"

    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), primary_key=True)
    exchange_rate: Mapped[float | None] = mapped_column(Float)
    intl_shipping: Mapped[int | None] = mapped_column(Integer)
    domestic_shipping: Mapped[int | None] = mapped_column(Integer)
    import_tax_rate: Mapped[float | None] = mapped_column(Float)
    platform_fee_rate: Mapped[float | None] = mapped_column(Float)
    min_margin: Mapped[float] = mapped_column(Float, nullable=False)
    min_score: Mapped[int] = mapped_column(Integer, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, onupdate=_now, nullable=False)


class Alert(Base):
    __tablename__ = "alerts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), index=True)
    product_id: Mapped[str | None] = mapped_column(ForeignKey("products.id"))
    kind: Mapped[str] = mapped_column(String(24), nullable=False)  # opportunity / season
    payload: Mapped[dict | None] = mapped_column(JSON)
    message: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now, nullable=False)
    read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
