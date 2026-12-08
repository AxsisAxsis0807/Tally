# Tally Phase 1 報告書（共通UI基盤）

版：1.1 ／ 対象：MAIN_UI（共通UI）のみ ／ 固有機能は未実装

初回監査 12 項目の修正内容と検証結果は `docs/PHASE1_FIX_REPORT.md` にまとめています。

## 1. 成果物

| パス | 役割 |
| --- | --- |
| `MAIN_UI/` | 他ツールへ移植する正式な共通UI（コンポーネント、設定画面、コア処理、5言語辞書、デザイントークン、README） |
| `TOOL_CONFIG/` | Tally の名前・ID・ロゴ記号（`#`）・アクセント色・操作ID・Tally固有文言 |
| `TOOL_UI/` | 固有UIスロット。Phase 1 では何も描画しない（中央は空白） |
| `TOOL_CORE/` | 固有処理。Phase 1 ではコードなし |
| `tests/` | 単体・構造（契約）・移植（別ツール設定での起動）テスト |
| `index.html` / `main.js` | ホスト。`MAIN_UI/styles/index.css` を読み込み、`createMainUI(TOOL_CONFIG).mount()` するだけ |
| `docs/screenshots/` | PC・スマホ・各メニュー／設定画面のスクリーンショット |

依存方向は `ホスト + TOOL_CONFIG → MAIN_UI` の一方向のみ。`MAIN_UI` は
`TOOL_CONFIG` / `TOOL_UI` / `TOOL_CORE` を import せず、ツール名・色・操作IDを
持ちません（`tests/contract.test.mjs` が機械的に検査）。

## 2. 検査結果（指示書 9 章）

| # | 検査項目 | 結果 | 根拠・備考 |
| --- | --- | --- | --- |
| 1 | クリーン依存インストール | PASS | `npm ci` 終了コード 0（Vite 7.3.8 / jsdom 26、lockfile 固定） |
| 2 | 構文・型チェック（該当時） | N/A | 素の ES Modules のため型チェック工程なし。テストとビルドで構文を担保 |
| 3 | ビルド | PASS | `npm run build` 終了コード 0（36 modules / JS 60.6 kB / CSS 14.6 kB） |
| 4 | ヘッダーの並び・色・線画・余白を参考画像と比較 | **NOT TESTED（画像未提供）** | 指示書に `header_reference.png` の添付がなく、比較対象画像がありません。文章仕様（順序・56px・#FBBF24・#E2E8F0・2本線ハンバーガー）に従って実装し、スクリーンショットで自己確認しています。画像をいただければ差分調整します |
| 5 | 黒帯・説明要素の混入なし | PASS | ヘッダーは白背景＋下1pxボーダーのみ。`PLAN_UI`・説明文・箱アイコン・ダミーボタンなし（`tests/contract.test.mjs`） |
| 6 | 360 / 390 / 430 / 768 / 1280px で横はみ出し・重なりなし | PASS | 各幅で `scrollWidth == innerWidth`、ヘッダー内に全操作が収まることを実測。全5言語 × 360px でも同様 |
| 7 | 左右ドロワー、設定階層、戻る／閉じる、フォーカスとキーボード | PASS | 階層移動・戻る・Esc・外側タップ・×を jsdom テストとブラウザ操作で確認。フォーカストラップとフォーカス復帰を実装 |
| 8 | 5言語の文言・レイアウト、ライト／ダーク切替 | PASS（レイアウトは5言語を実測） | 5辞書のキー完全一致をテスト。ja/en/ko/zh/es を 360px で切替し、はみ出しなし・中央空白を実測。ダークは色値（#0F172A / #1E293B）を実測 |
| 9 | 設定保存とリロード復元、キー割り当て、重複拒否、入力中の抑止 | PASS | リロード後もテーマ・言語・背景が復元。重複は拒否し他割り当てを上書きしない（テスト）。入力欄・IME・長押しリピート・修飾キー単独を抑止 |
| 10 | 背景切替が仕様通り、未接続の配信機能を動作済みと誤認させない | PASS | 背景（通常／透過／グリーン #00FF00／ブルー #0000FF）とパネル ON/OFF・不透明度は共通外枠に反映。文字色・サイズ・影・スタンバイ・自動格納は「未接続」表示で値のみ保存 |
| 11 | その他のツールのリンクが設定から解決、未設定時に架空ページへ飛ばない | PASS | `links.toolsHubUrl` 空のときは `aria-disabled` のボタン＋「未公開」通知のみ。設定時のみ `rel="noopener noreferrer"` の実リンク |
| 12 | MAIN_UI の依存関係確認と別設定での移植検証 | PASS | `Chime` / `♪` / `#DB2777` / 操作ID `bang`・`hush` / 保存キー `chime:mainui:v2` で起動し、ヘッダー・ドロワー・設定・キー登録・テーマ・言語・OBS枠を検証（`tests/portability.test.mjs`） |
| 13 | 固有処理・仮表示・秘密情報の混入なし | PASS | 契約テストでツール名・色・操作ID・プレースホルダ文言を検査。秘密情報なし（`.env` 等も未使用） |
| 14 | 修正後の回帰検査と中央が空であることの再確認 | PASS | 全26テスト再実行で green。全画面幅・全言語で `.mui-panel` の textContent が空であることを実測 |
| 15 | iPhone 実機 | **NOT TESTED** | 実機を操作できないため未検証。JS/CSS 上は入力16px以上・セーフエリア・`100dvh`・縦スクロール・`viewport-fit=cover` に対応済み |

自動テスト：`npm test` → 26 tests / 26 pass / 0 fail。

## 3. スクリーンショット（`docs/screenshots/`）

| ファイル | 内容 |
| --- | --- |
| `01-desktop-1280-light.png` | PC 通常画面（ライト、中央は空白） |
| `02-left-menu.png` | 左ドロワー：メニュー階層（未接続は理由付きで無効） |
| `03-settings-list.png` | 設定一覧（5項目） |
| `04-keybinds.png` | キー割り当て（初期キー ↑ / ↓、他は未設定） |
| `05-broadcast.png` | 配信画面設定（未接続バッジ付き） |
| `06-broadcast-green.png` | 背景「グリーン」を共通外枠に適用 |
| `07-right-general.png` | 右ドロワー：一般表示設定 |
| `08-dark-1280.png` | ダークテーマ |
| `09-mobile-390-dark.png` | スマホ 390px |
| `10-mobile-menu.png` | スマホ 390px 左ドロワー（縦スクロール可） |
| `11-mobile-360-es.png` | 最狭 360px・スペイン語（ラベルは「Otras herramientas」と完全表記） |
| `12-mobile-keybinds.png` | スマホ 360px キー割り当て（横はみ出しなし） |
| `13-mobile-broadcast.png` | スマホ 360px 配信画面設定 |
| `14-header-360-ja.png` | 360px・日本語（ヘッダー余白と文字サイズ最適化後） |
| `15-panel-opacity-0.png` | パネル不透明度 0% でも中央コンテンツは不透明 |
| `16-obs-transparent.png` | OBS 表示（透過背景・操作用UIは映像に含まれない） |
| `17-mobile-broadcast-preview.png` | 390px 配信画面設定（背景プレビュー） |

## 4. 再現手順

```bash
npm ci
npm run dev     # http://localhost:5173
npm test        # 42 checks
npm run build
```

ブラウザ確認：幅 360 / 390 / 430 / 768 / 1280 で通常画面 → ハンバーガー →
設定 → 各詳細 → 戻る → Esc → 歯車 → 言語・テーマ → リロード。
`?obs=true` で表示専用枠（操作UIは映像に含めず、Esc またはポインタ移動で表示される退出ボタンで戻る）。

## 5. 未実装・制約（明示）

* 中央のツール本体、カウンター増減、ゲージ、履歴、Undo、達成演出：未実装（意図的）。
* 配信モード起動／OBS用URLコピー／リモート操作ウィンドウ：無効＋理由表示のみ。
* `?remote` / `?trigger`、OBS 実通信、外部ギフト連携：未実装。
* 文字色・表示サイズ・影・スタンバイ出現・自動格納：値の保存と接続口のみ（UI に「未接続」表示）。
* グローバルホットキー（他アプリ操作中）：Web では不可。対応済みとは扱いません。
* アカウント・別端末同期・PWA・広告本番：未実装。localStorage は同一オリジンのみ。
* プライバシーポリシー本文：未作成（導線の構造のみ）。
* ツール一覧（Tools Hub）：別リポジトリ。`toolsHubUrl` 未設定のため「未公開」表示。
* 参考画像 `header_reference.png` 未提供のため、画像とのピクセル比較は未実施。
* iPhone 実機検証は未実施。
