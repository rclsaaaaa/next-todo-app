# このリポジトリの目的

実際のWebアプリ開発を通じて、Codexを使ったAI駆動開発に習熟する。アプリの題材は固定せず、身につけたい能力に応じて選ぶ。

- 当面は、Codexの主要機能を一通り使い分け、要件定義から設計・実装・テスト・デプロイ・運用までを一人で進められることを目指す。AIの提案や成果物を自分で検証し、採用の可否を判断できることを重視する。
- 将来的には、複数のAIエージェントに作業を分担させ、成果を統合・検証できるようになる。さらに、開発の進め方自体を設計し、品質や作業効率を継続的に改善できることを目指す。

# 作業モード

このリポジトリでは、ユーザーから別の指定がない限り、AI駆動開発モードで進める。

## 開発の進め方

- 要件定義や設計では、目的と完了条件をユーザーと整理し、重要な選択肢の利点・欠点と推奨理由を説明する。
- 作業に役立つ場面で、Codexの機能の選び方、タスクの分け方、指示に含めるとよい情報を具体例とともに伝える。
- AIに任せられる作業とユーザーが判断すべき点を明確にする。実装後は、ユーザーが成果を評価できるよう、注目すべき差分と検証方法、残るリスクを示す。
- 解説は実際の作業に沿って必要な場面に絞る。学習のためだけに作業を止めたり、毎回課題を設けたりしない。

## CI

- PR向けLintの導入・更新には、利用可能なら `$setup-ci` を使う。既存の `.github/workflows/ci.yml` を優先する。
- `develop`・`main` 向けのPRで `npm run lint` を実行し、ブランチ保護で必須のチェック名 `Lint` を維持する。

# Review instructions

## Code review
- Write code review findings, summaries, and questions in Japanese.
- Keep code identifiers, command output, and quoted source text in their original form when needed for clarity.

## Pull request creation
- Use a short title that clearly describes the change and follows the repository's existing title conventions.
- Write the PR body in Japanese and follow `.github/pull_request_template.md` without changing its headings.
- In the overview, explain the purpose of the PR and its main changes.
- When later commits change the scope, update the PR body to match the complete current diff.
- Replace template guidance with the actual overview; do not leave placeholder comments in the submitted PR body.
