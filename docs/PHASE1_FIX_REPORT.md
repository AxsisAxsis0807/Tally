# Tally Phase 1 共通UI 修正報告書（初回監査 12 項目）

版：1.0 ／ 対象：`MAIN_UI`（共通UI）のみ ／ 固有機能は未実装のまま
監査対象コミット：`9d9ec7d` ／ 作業ブランチ：`freebuff/71e4f9e3123c788f3b8e9a4b`

本書は ChatGPT による初回監査 20 項目のうち、Freebuff 標準 AI 担当の 12 項目
（UI-03 / 04 / 06 / 08 / 09 / 10 / 11 / 15 / 16 / 17 / 18 / 19）の修正報告です。
Codex 担当の残り 8 項目には着手しておらず、Phase 2（カウンター等の固有機能）にも
進んでいません。中央部分は引き続き空白です。

## 1. 方針

* 承認済みのヘッダーデザイン・並び順・色・線画は維持し、削除した操作はありません。
* `MAIN_UI` / `TOOL_CONFIG` / `TOOL_UI` / `TOOL_CORE` の分離と固定命名規則を維持。
  `MAIN_UI` はツール名・色・操作IDを一切持ちません（契約テストで機械検査）。
* 未接続機能は「未接続」表示のままです。動作済みとしては扱いません。
* 有料サービス・外部通信・課金要素は追加していません（依存追加もなし）。

## 2. 修正一覧

| ID | 項目 | 状態 |
| --- | --- | --- |
| UI-03 | 背景と固有コンテンツの不透明度の分離 | 修正済み・検証済み |
| UI-04 | OBS の完全透過対応 | 修正済み・検証済み（実機 OBS は未検証） |
| UI-06 | 通常画面と配信画面の背景設定の分離 | 修正済み・検証済み |
| UI-08 | 「その他のツール」の完全表記 | 修正済み・検証済み |
| UI-09 | キー登録時の長押し防止 | 修正済み・検証済み |
| UI-10 | 保存失敗時の通知 | 修正済み・検証済み |
| UI-11 | 設定階層の維持 | 修正済み・検証済み |
| UI-15 | ツール固有設定の翻訳対応 | 修正済み・検証済み |
| UI-16 | OBS 終了ボタンの映り込み防止 | 修正済み・検証済み（実機 OBS は未検証） |
| UI-17 | ヘッダーの余白と文字サイズの最適化 | 修正済み・検証済み |
| UI-18 | タッチ操作領域の改善 | 修正済み・検証済み（実機タッチは未検証） |
| UI-19 | 長いツール名への対応 | 修正済み・検証済み |

## 3. 項目別の詳細

### UI-03 背景と固有コンテンツの不透明度の分離

* **修正内容**：パネルを「背景レイヤー（`.mui-panel__bg`）」と「コンテンツレイヤー
  （`.mui-tool-slot`）」に分割。不透明度は背景レイヤーにのみ設定し、パネル本体
  （`.mui-panel`）には `opacity` を付けません。コンテンツは `z-index: 1` で上に載ります。
* **変更ファイル**：`MAIN_UI/components/stage.js`、`MAIN_UI/styles/base.css`、
  `tests/fixes.test.mjs`。
* **テスト方法**：スロットに検証用コンテンツ（数字）を描画し、設定画面の
  「パネルの不透明度」を 0% にして、背景・パネル・コンテンツの Computed opacity を実測。
  自動テストでも背景レイヤーのみが 0 になり、コンテンツが背景レイヤーの子でないことを検査。
* **検証結果**：PASS。背景レイヤー `opacity: 0`、パネル `opacity: 1`、コンテンツ
  `opacity: 1`（数字は完全に不透明）。スクリーンショット `15-panel-opacity-0.png`。
* **残存問題**：なし。

### UI-04 OBS の完全透過対応

* **修正内容**：`?obs=true` かつ背景「完全透過」のとき、`html` に
  `mui-obs-transparent` を付与し、`html` / `body` / `.mui-root` / `.mui-stage` の
  背景をすべて `transparent` に、ステージの市松模様も `none` にします。市松模様は
  通常ブラウザでの確認用としてのみ残しています。
* **変更ファイル**：`MAIN_UI/index.js`（`applyStage` / `destroy`）、
  `MAIN_UI/styles/base.css`、`tests/fixes.test.mjs`。
* **テスト方法**：`?obs=true` で背景を透過に設定し、4 要素の
  `getComputedStyle().backgroundColor` と `backgroundImage` を実測。
* **検証結果**：PASS。`html` / `body` / `.mui-root` / `.mui-stage` すべて
  `rgba(0, 0, 0, 0)`、`backgroundImage: none`。終了ボタンは `opacity: 0` /
  `pointer-events: none` で映像に含まれません（スクリーンショット `16-obs-transparent.png`）。
* **残存問題**：OBS Studio のブラウザソース実機での透過確認は未実施（後述）。

### UI-06 通常画面と配信画面の背景設定の分離

* **修正内容**：`broadcast.screenBackground`（配信表示用）と、通常画面への適用
  （`broadcast.applyToNormalView`、既定 **オフ**）を分離しました。`?obs=true` では
  常に配信背景を使用し、通常ブラウザでは明示的にオンにした場合のみ適用します。
  設定画面には背景プレビュー（`.mui-preview__screen`）を追加し、選択した背景を
  通常画面を変えずに確認できます。説明文も「プレビューと配信表示に反映」に修正。
* **変更ファイル**：`MAIN_UI/core/store.js`（既定値）、`MAIN_UI/components/stage.js`
  （`resolveBackground`）、`MAIN_UI/components/settings/broadcast.js`、
  `MAIN_UI/styles/settings.css`、`MAIN_UI/i18n/{ja,en,ko,zh,es}.js`、
  `tests/fixes.test.mjs`、`tests/portability.test.mjs`。
* **テスト方法**：背景をグリーンに変更しただけでは通常画面が変わらないこと、
  「通常画面にも適用」をオンにすると変わること、オフに戻すと戻ること、
  `?obs=true` では常に反映されることを自動テストで確認。ブラウザではプレビューが
  緑になり、通常画面はテーマ背景のままであることを実測。
* **検証結果**：PASS。`broadcast.applyToNormalView === false` で
  `stage.dataset.bg === 'normal'`、オンで `'green'`。保存値は常に保持。
  スクリーンショット `05-broadcast.png` / `17-mobile-broadcast-preview.png`。
* **残存問題**：390px では背景セレクトの文字が「グリーン #00C…」と切れます
  （値は判別可能。既存のセレクト最大幅指定によるもので、新たな崩れではありません）。

### UI-08 「その他のツール」の完全表記

* **修正内容**：短縮ラベル（`header.otherToolsShort`）と 600px 以下での差し替えを
  削除し、全言語・全幅で完全表記のみを表示します。`header.otherToolsShort` は
  5 辞書すべてから削除しました。狭幅ではラベルを省略せず、余白・文字サイズ・
  ツール名側の縮小で吸収します。
* **変更ファイル**：`MAIN_UI/components/header.js`、`MAIN_UI/styles/header.css`、
  `MAIN_UI/styles/responsive.css`、`MAIN_UI/i18n/{ja,en,ko,zh,es}.js`、
  `tests/fixes.test.mjs`。
* **テスト方法**：5 言語で辞書に短縮キーが存在しないこと、DOM に
  `.mui-tools-link__short` が生成されないこと、表示文字列を実測。
* **検証結果**：PASS。日本語は常に「その他のツール」。360px でも 5 言語すべてで
  ラベルが欠けません（ja「その他のツール」/ en「Other tools」/ ko「다른 도구」/
  zh「其他工具」/ es「Otras herramientas」）。スクリーンショット
  `14-header-360-ja.png` / `11-mobile-360-es.png`。
* **残存問題**：なし。

### UI-09 キー登録時の長押し防止

* **修正内容**：キー割り当てのキャプチャハンドラで `KeyboardEvent.repeat` を
  先頭で無視するようにしました。修飾キー単独判定（`eventToKeyId` が `null`）と
  IME 入力抑止（`isComposing` / `keyCode === 229`）はそのまま維持しています。
  リピート中もキャプチャ状態は維持され、最初の実押下のみ登録されます。
* **変更ファイル**：`MAIN_UI/components/settings/keybinds.js`、`tests/fixes.test.mjs`。
* **テスト方法**：登録待ち状態で `repeat: true` のキーイベントを送出し、割り当てが
  変わらないこと・キャプチャが継続することを確認。続けて通常押下で登録されること、
  重複時に上書きしないことも既存テストで再確認。
* **検証結果**：PASS（自動テスト）。
* **残存問題**：なし。

### UI-10 保存失敗時の通知

* **修正内容**：`createStore` に `onPersistError` を追加し、書き込み失敗時に
  `status.saveFailed` を現在の言語で通知します。値はメモリ上に保持され、操作は
  継続できます（保存成功とは表示しません）。連続失敗は 4 秒間で 1 回に集約。
* **変更ファイル**：`MAIN_UI/core/store.js`、`MAIN_UI/index.js`、
  `MAIN_UI/i18n/{ja,en,ko,zh,es}.js`、`tests/fixes.test.mjs`。
* **テスト方法**：`localStorage` の get/set/remove がすべて例外を投げる環境で起動し、
  設定変更後に (1) 例外が出ない (2) メモリ上の値が反映される (3) トーストに
  「保存できませんでした」が出る、を確認。5 言語すべてにキーがあることも検査。
* **検証結果**：PASS（自動テスト）。実ブラウザでの容量超過再現は未実施。
* **残存問題**：なし。

### UI-11 設定階層の維持

* **修正内容**：`drawer.refresh()` がナビゲーションスタックを
  `[root, 現在地]` に縮めていたため、中間階層（設定一覧）が失われていました。
  スタックを保持したまま再描画するよう修正し、現在のビューが消えた場合のみ
  ルートへ戻します。言語・テーマ変更時の再描画でも階層が維持されます。
* **変更ファイル**：`MAIN_UI/components/drawer.js`、`tests/fixes.test.mjs`。
* **テスト方法**：メニュー → 設定 → キー割り当て と進んだ状態で言語を切り替え、
  タイトルが「キー割り当て」のままであること、戻るで「設定」→「メニュー」と
  1 段ずつ戻ることを確認。
* **検証結果**：PASS（自動テスト）。
* **残存問題**：なし。

### UI-15 ツール固有設定の翻訳対応

* **修正内容**：`generalSettings` の `titleKey` を、設定一覧の行と詳細画面の
  タイトルの両方で、描画のたびに辞書から解決する `resolveSectionTitle()` を追加。
  未翻訳時は `title`（文字列または関数）→ `id` の順にフォールバックするため、
  既存の `title` 指定との互換性も維持しています。言語切替時も即時反映されます。
* **変更ファイル**：`MAIN_UI/components/general-drawer.js`、
  `MAIN_UI/components/settings/general.js`、`MAIN_UI/index.js`（`ctx.resolveSectionTitle`）、
  `MAIN_UI/README.md`、`tests/fixes.test.mjs`。
* **テスト方法**：`titleKey` を持つセクションと `title` を持つセクションを登録し、
  en → ja → en と切り替えて一覧ラベルとページタイトルを確認。
* **検証結果**：PASS。`Layout` ⇄ `レイアウト` が一覧・タイトル両方で追従。
  `title` 指定のセクションも従来どおり表示。
* **残存問題**：なし。

### UI-16 OBS 終了ボタンの映り込み防止

* **修正内容**：`?obs=true` の終了ボタンを常時表示から「非表示（`opacity: 0` /
  `pointer-events: none`）」に変更し、ポインタ移動・タッチ・フォーカス時のみ
  2.6 秒表示、その後自動で隠れるようにしました。Esc キーでも配信モードを終了
  できます（映像に何も描画されない退出手段）。OBS 表示ではキー未接続の
  トーストも出さないようにし、操作用 UI が映像に混入しないようにしています。
* **変更ファイル**：`MAIN_UI/index.js`（`renderObsExit` / `exitObsMode` /
  `notifySaveFailure` 周辺の分岐 / `destroy`）、`MAIN_UI/styles/settings.css`、
  `tests/fixes.test.mjs`。
* **テスト方法**：`?obs=true` で初期状態が非表示であること、`pointermove` で
  表示されること、Esc で退出処理が呼ばれること、キー押下でトーストが出ないことを
  自動テストで確認。ブラウザではボタンの `opacity` と `pointer-events` を実測。
* **検証結果**：PASS。`opacity: 0` / `pointer-events: none`、ヘッダーなし、
  中央は空白（スクリーンショット `16-obs-transparent.png`）。
* **残存問題**：OBS Studio 実機での見え方（マウス移動が発生しないこと）は未検証。

### UI-17 ヘッダーの余白と文字サイズの最適化

* **修正内容**：ブレークポイントを 767 / 600 / 400 / 340px に整理し、幅に応じて
  ヘッダーの左右パディング（16 → 12 → 10 → 6px）、gap（12 → 8 → 4 → 2px）、
  ロゴ（21 → 19 → 18px）、ツール名（16 → 15 → 14px）、ツールリンク
  （14 → 12 → 11.5px）を段階的に調整。アイコンは 44px のまま維持し、
  ヘッダー高さは 56px 固定です。
* **変更ファイル**：`MAIN_UI/styles/responsive.css`、`MAIN_UI/styles/header.css`、
  `MAIN_UI/components/header.js`、`tests/fixes.test.mjs`。
* **テスト方法**：360 / 390 / 430 / 768 / 1280px × 5 言語で、`scrollWidth`、
  ヘッダーの `scrollWidth`/`clientWidth`、ツールラベルの欠け、右端の操作の
  ビューポート内位置、ヘッダー高さを実測。
* **検証結果**：PASS。全 25 条件で横はみ出しなし、ラベル欠けなし、ヘッダー 56px。
  右端の操作は 360px で 354px（ビューポート内）。
* **残存問題**：なし。

### UI-18 タッチ操作領域の改善

* **修正内容**：`--mui-control-h: 44px` を基準に、アイコンボタン（既存 44）、
  ツールリンク、言語メニュー項目、セレクト、カラーピッカー、ボタン、
  スライダー、OBS 終了ボタンを 44px 以上に統一。スイッチは見た目 46×28 を
  維持したまま、`::after` で上下 ±10px・左右 ±6px のタップ領域を拡張しました
  （実効 約 58×48px）。
* **変更ファイル**：`MAIN_UI/styles/settings.css`、`MAIN_UI/styles/header.css`、
  `MAIN_UI/styles/tokens.css`（既存の 44px トークンを利用）、`tests/fixes.test.mjs`。
* **テスト方法**：390px でヘッダー・メニュー・配信画面設定・キー割り当ての
  操作要素の矩形を実測（44px 未満を抽出）。スイッチは `elementFromPoint` で
  表示領域外のタップ判定を確認。CSS の該当宣言も自動テストで検査。
* **検証結果**：PASS。表示上のスイッチ（46×28）以外に 44px 未満の操作要素は
  0 件。スイッチのタップ判定は上 -9px 〜 下 +10px・左 -5px まで有効（約 47px 高）。
* **残存問題**：実機でのタップ精度は未検証。

### UI-19 長いツール名への対応

* **修正内容**：ツール名は `min-width: 0` + `text-overflow: ellipsis` で最初に
  縮む要素とし、`title` 属性に完全名を保持。ツールリンクは `flex: none` で
  絶対に縮めず、スペーサーは 0 まで縮みます。アイコン・操作は削除しません。
* **変更ファイル**：`MAIN_UI/styles/header.css`、`MAIN_UI/styles/responsive.css`、
  `MAIN_UI/components/header.js`、`tests/fixes.test.mjs`。
* **テスト方法**：360px でツール名を「Tally Counter Deluxe Pro Max」に差し替え、
  ヘッダーの `scrollWidth`、右端操作の位置、ラベルの欠け、省略記号の適用を実測。
  別名・別色の構成（`Chime` / `Tally Counter Deluxe Pro Max`）でも起動を確認。
* **検証結果**：PASS。ヘッダー `scrollWidth 360 == clientWidth 360`、右端操作
  354px、ツール名は 68px に縮み `ellipsis`、「その他のツール」は欠けなし。
* **残存問題**：長い名前は折り返さず省略されます（仕様どおり）。

## 4. 検証条件の実施結果

| 検証項目 | 結果 | 根拠 |
| --- | --- | --- |
| クリーンインストール | PASS | `npm ci` 終了コード 0（lockfile 変更なし、脆弱性 0） |
| 構文チェック | PASS | `node --check` を `main.js` と `MAIN_UI` / `TOOL_*` / `tests` の全 JS・MJS に実行、失敗 0 |
| 全既存テスト | PASS | `npm test` 42 / 42 pass（既存 26 を含む） |
| 各修正項目の追加テスト | PASS | `tests/fixes.test.mjs` に 16 件追加（UI-03〜19 と回帰） |
| 本番ビルド | PASS | `npm run build` 終了コード 0（36 modules / JS 64.80 kB / CSS 16.17 kB） |
| 360 / 390 / 430 / 768 / 1280px | PASS | 5 幅 × 5 言語 = 25 条件で横はみ出し・重なりなし |
| 日本語・英語・韓国語・中国語・スペイン語 | PASS | 25 条件でラベル欠けなし、辞書キー完全一致 |
| ライト / ダーク | PASS | dark: page `rgb(15,23,42)` / panel `rgb(30,41,59)` / text `rgb(241,245,249)` |
| キー登録・保存・設定階層の回帰 | PASS | 重複拒否・リピート無視・Esc キャンセル・階層維持・リロード復元 |
| OBS 透過表示の背景 | PASS | html/body/root/stage が `rgba(0,0,0,0)`、市松模様なし |
| MAIN_UI の独立性 | PASS | 契約テスト（ツール名・色・操作ID・import 方向） |
| 異なるツール名・テーマカラーでの移植 | PASS | `Chime` / `♪` / `#DB2777` / `chime:mainui:v2` で起動・操作 |
| 中央に固有機能・仮UIが混入していない | PASS | `.mui-panel` の textContent が空、`button/img/svg` 0 件 |

## 5. スクリーンショット（`docs/screenshots/`）

| ファイル | 内容 |
| --- | --- |
| `05-broadcast.png` | 配信画面設定（背景プレビューと「通常画面にも適用」を追加） |
| `06-broadcast-green.png` | グリーン背景を明示的に通常画面へ適用した状態 |
| `11-mobile-360-es.png` | 360px・スペイン語。ラベルは「Otras herramientas」と完全表記 |
| `14-header-360-ja.png` | 360px・日本語。ヘッダー余白と文字サイズの最適化後 |
| `15-panel-opacity-0.png` | パネル不透明度 0% でも中央コンテンツ（検証用の数字）は不透明 |
| `16-obs-transparent.png` | OBS 表示（透過背景）。ヘッダー・終了ボタンとも映像に含まれない |
| `17-mobile-broadcast-preview.png` | 390px の配信画面設定（背景プレビュー） |

既存の `01`〜`13` も同じビルドで再確認しています（`05` / `06` / `11` は差し替え）。

## 6. 未検証・制約（明示）

* **OBS Studio 実機**：ブラウザソースとしての透過・映り込みは未検証です。DOM と
  Computed Style の実測、および Esc / ポインタ移動による表示制御までを確認しました。
* **iPhone / Android 実機タッチ**：実機での操作感・セーフエリアは未検証です。
* **容量超過による保存失敗の実ブラウザ再現**：例外を投げるストレージを注入した
  自動テストのみ。UI 通知の文言・言語切替は確認済みです。
* **参考画像とのピクセル比較**：`header_reference.png` が依然として未提供のため
  未実施です。文章仕様とスクリーンショットによる自己確認に留まります。
* **Safari / Firefox 実機**：Chromium 系（クラウドブラウザ）のみで表示確認。
* 390px で背景セレクトの値が「グリーン #00C…」と省略されます（判別可能な範囲。
  既存のセレクト最大幅によるもので、今回の修正による退行ではありません）。
* 中央のツール本体、カウンター、ゲージ、履歴、Undo、配信モード起動、OBS 実通信、
  `?remote` / `?trigger`、アカウント・同期・PWA・広告は未実装のままです。

## 7. 担当範囲外（未着手）

Codex 担当の 8 項目、および Phase 2（固有機能）には着手していません。
Phase 1 の共通UIのみを対象とし、デザインの承認も得たうえでの修正です。

## 8. 再現手順

```bash
npm ci
npm test        # 42 checks
npm run build
npm run dev     # http://localhost:5173
```

ブラウザ確認：360 / 390 / 430 / 768 / 1280px、ja/en/ko/zh/es、ライト/ダーク、
`?obs=true`（透過背景・終了ボタン非表示）、設定階層と言語切替、キー登録。
