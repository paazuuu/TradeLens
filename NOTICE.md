# NOTICE

本プロジェクト（CrossBorder Opportunity AI / 日中越境商品リサーチAI）のUI土台は、
以下のオープンソースプロジェクトを基に構築されています。

- プロジェクト: next-shadcn-admin-dashboard
- 作者: Mohammed Arham Khan
- リポジトリ: https://github.com/arhamkhnz/next-shadcn-admin-dashboard
- ライセンス: MIT License（`LICENSE` 参照）

採用時点（2026年8月時点）の最新mainブランチを取得し、UI/UXの土台として利用しています。
以降、本プロジェクト独自の機能（AI Research, Opportunity Score, Japan/China Direction,
Seasonal Opportunity, Product Match, Profit Simulator 等）を追加・改変しています。

商品画像・商品説明・価格データ・ブランド情報・販売サイトデータ等、UIテンプレートの
MITライセンスとは別に、各データソースの利用規約・ライセンスを個別に確認する必要が
あります（詳細: `docs/development_plan.md` セクション97参照）。

## 開発用のスキル（`.claude/skills/`）

画面づくりの指針として、次のスキルを同梱しています。アプリの動作には使いません。

- プロジェクト: ibelick/skills（`baseline-ui`・`improve-ui`・`fixing-accessibility`・`fixing-motion-performance`）
- 作者: Julien Thibeaut
- リポジトリ: https://github.com/ibelick/skills （コミット `301548b`）
- ライセンス: MIT License（`.claude/skills/LICENSE-ibelick-skills` 参照）

考え方の相談役として、次のスキルも同梱しています。こちらもアプリの動作には使いません。

- プロジェクト: nuwa-skill（`huashu-nuwa`・`munger-perspective`）。`huashu-nuwa/.last-update-check` を加えて更新確認を切り、ほかは変更なし
- 作者: Huashu (花叔)
- リポジトリ: https://github.com/alchaincyf/nuwa-skill （取得元: https://github.com/paazuuu/nuwa-skill 、コミット `9ea3fb2`）
- ライセンス: MIT License（各フォルダーの `LICENSE` 参照）
- `munger-perspective` は公開された言行をもとに作られたもので、チャーリー・マンガー本人の発言や推薦ではありません
