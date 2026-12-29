# あなたの心をあばく — DEEP PSYCHE SCAN

選択式の深層心理テストと「回答までの迷い時間」の解析を組み合わせ、あなたの**表の仮面と裏の本性**を浮かび上がらせるミステリアス＆ダークネオン仕様のスマホ最適化Webアプリ（PWA）です。

## 主な機能

- **4つの深層心理スキャン（全24問・16タイプ）＋リモート自動更新対応**
  1. `SCAN-01` **仮面と本性スキャン**：周囲に見せている表の顔と裏の本性のギャップを解析
  2. `SCAN-02` **禁断の欲求スキャン**：承認・支配・逃避・独占など、理性の奥の渇望を解析
  3. `SCAN-03` **恋愛の深層・沼スキャン**：恋に落ちるトリガーと心の弱点を解析
  4. `SCAN-04` **心の限界サインスキャン**：無意識に起動するストレス防衛システムと回復法を解析
- **ためらい検知レポート（行動解析）**
  - 各質問の回答所要時間を裏で計測し、最も長く迷った質問に対する「見透かしコメント」を結果に表示
- **深層5軸SVGレーダーチャート＆スキャン演出**
  - 理性・衝動・防衛・渇望・感受の5軸を可視化
- **総合心理カルテ＆解析履歴**
  - 複数テーマを診断すると統合アーキタイプと解除コレクションが解放（すべて端末内 LocalStorage に保存）
- **SNSシェア＆結果カードPNG画像生成**
  - 診断結果を縦長デザインカード（900×1260px PNG）として端末に保存可能
- **リモートJSON自動同期（アプリ再審査不要で回答を更新）**
  - 起動時はキャッシュ／内蔵データで0秒起動しつつ、裏側で `content/manifest.json` を確認して最新 `content/tests.json` を自動同期します。

---

## 起動方法

### 方法1：サーバー不要・ダブルクリックで即起動（配布・単体テスト向け）
同封の **`kokoro-abaku-standalone.html`** 1ファイルだけを任意のPCにコピーし、そのままダブルクリックしてブラウザで開くだけで動作します（Python・Node.js・Webサーバー不要）。

### 方法2：PWAフル機能版（ローカルサーバー起動）
ビルド不要です。プロジェクトフォルダでローカルHTTPサーバーを起動してブラウザで開くだけで動作します。

```powershell
cd C:\Users\asqdg\.gemini\antigravity\scratch\kokoro-abaku
python -m http.server 8123
```

起動後、ブラウザで `http://localhost:8123` を開いてください。

---

## Google Play 公開＆回答自動更新パイプライン（案1）セットアップ手順

Google Play へアプリを公開した後、**ストア再審査なしで質問・選択肢・新テーマを自動更新する仕組み**を組み込んでいます。

### 1. GitHub リポジトリへプッシュ＆Pages有効化
1. このフォルダを GitHub リポジトリ（`main` ブランチ）へプッシュします。
2. GitHub の **Settings → Pages → Source** を **GitHub Actions** に設定します。
3. `.github/workflows/deploy-pages.yml` が自動実行され、`https://<あなたのID>.github.io/<リポジトリ名>/content/manifest.json` で配信が始まります。

### 2. 自動更新用の Gemini API キーを登録
1. GitHub の **Settings → Secrets and variables → Actions → Secrets** に `GEMINI_API_KEY` を登録します。
2. `.github/workflows/auto-update-content.yml` が毎週月曜 09:00（JST）に自動実行されます（Actions タブから手動実行も可能）。
   - Gemini API で新しい質問・選択肢または新テーマを生成
   - `scripts/validate_content.py` で **重複ゼロ・スコア均衡・配置分散・Google Play安全フィルター** を自動検証
   - 通過したものだけを **Pull Request** として自動作成 → 内容を確認してマージすると即座に配信されます

### 3. Google Play 向け Android パッケージ化時の設定
- **TWA（Bubblewrap 等）で公開する場合**：GitHub Pages の URL をそのまま指定するだけでOKです（`src/config.js` の変更不要）。
- **Capacitor でネイティブ同梱公開する場合**：`src/config.js` の `manifestUrl` を GitHub Pages の公開URLへ変更してビルドします。
  ```js
  manifestUrl: 'https://<あなたのID>.github.io/<リポジトリ名>/content/manifest.json'
  ```

### ローカルでの品質ゲート／生成テストコマンド
```powershell
# 配信データの品質ゲート検証（重複・均衡・安全NGワード検査）
python scripts/validate_content.py

# Gemini API による回答リフレッシュのドライラン（要 GEMINI_API_KEY）
python scripts/generate_content.py --mode refresh-questions --dry-run
```
