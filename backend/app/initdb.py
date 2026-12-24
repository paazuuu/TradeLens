"""DB 初期化 CLI。テーブルを作成し、空ならデモデータを投入する。

python -m app.initdb                 # 作成 + デモデータ（既存データがあれば投入しない）
python -m app.initdb --schema-only   # 作成のみ
"""

from __future__ import annotations

import sys

from .db import SessionLocal, init_db
from .seed import seed_demo_data


def main() -> None:
    init_db()
    print("tables created.")
    if "--schema-only" not in sys.argv:
        with SessionLocal() as session:
            print(f"demo products added: {seed_demo_data(session)}")


if __name__ == "__main__":
    main()
