# 麻雀スコアシートモバイル

麻雀スコアシートのデジタル版モバイルアプリです。

## 主な機能

- 3人麻雀/4人麻雀の選択対応
- 半荘ごとのポイント記録（順位自動判定）
- チップ移動の記録（🎉アイコン）
- SQLiteによるローカルデータ保存
- 総合スコア・順位分布の表示
- 履歴の削除機能（長押し操作）
- 時系列での記録表示
- ゲーム終了時の総合スコア表示（メダル付きランキング）
- ゲームの中断・再開機能
- 過去のゲーム一覧の閲覧
- スコア記録完了ダイアログ
- ゲーム共有機能（6桁の数字のセッションコードで進行中・終了済みのゲームを共有）
- 入力値のリセットボタン（スコア・チップ各エリア）
- 入力中の値のプラス（緑）/マイナス（赤）色分け表示
- 使い方ガイド（7枚スライド・画面モックアップ付き）
- 記録・削除・ゲーム終了などの確定時の触覚フィードバック（iOS/Android）
- ダークモード対応（端末の外観設定に追従）

## 技術スタック

- **React Native**: 0.81.5
- **Expo**: ~54.0.33
- **expo-router**: ~6.0.23（ファイルベースルーティング）
- **expo-sqlite**: ^16.0.10（SQLiteデータベース）
- **expo-haptics**: ~15.0.8（触覚フィードバック）
- **expo-linear-gradient**: ^15.0.8（グラデーション背景）
- **TypeScript**: ~5.9.2

## セットアップ

### 前提条件

- Node.js 18以上
- npm または yarn

### インストール

```bash
# プロジェクトディレクトリに移動
cd mahjong-score-table

# 依存パッケージのインストール
npm install

# または
yarn install
```

### 実行

```bash
# 開発サーバーの起動
npm start

# iOSシミュレーターで実行
npm run ios

# Androidエミュレーターで実行
npm run android

# Webブラウザで実行
npm run web
```

## プロジェクト構造

```
mahjong-score-table/
├── app/
│   ├── _layout.tsx             # ルートレイアウト（SafeAreaProvider）
│   └── index.tsx               # メイン画面ナビゲーション・画面状態管理
├── database.ts                 # SQLite データベース操作・ゲーム共有機能
├── haptics.ts                  # 触覚フィードバック（iOS/Android のみ。発火箇所と種類はファイル冒頭を参照）
├── screens/
│   ├── SetupScreen.tsx         # プレイヤー設定・使い方ガイド・インポート機能
│   ├── GameScreen.tsx          # ゲーム画面（記録・閲覧・共有兼用）
│   └── PastGamesScreen.tsx     # 過去のゲーム一覧画面
├── components/
│   ├── DrumRollInput.tsx       # ドラムロール入力UI
│   ├── SummaryCards.tsx        # 総合スコア表示
│   ├── HistoryTable.tsx        # 記録履歴テーブル
│   └── FinishGameModal.tsx     # ゲーム終了モーダル
├── theme/
│   ├── colors.ts               # デザイントークン（ライト / ダークの色パレット）
│   └── index.ts                # 外観設定への追従（useThemeColors / makeStyles）
├── App.tsx                     # レガシーエントリポイント
├── generate_assets.py          # アプリアイコン・プロモーション画像生成スクリプト
├── assets/
│   ├── icon.png / splash.png / favicon.png  # アプリアセット
│   ├── iphone/                 # iPhone用プロモーション画像（1242×2688）
│   │   └── promo_1〜6_*.png
│   ├── ipad/                   # iPad用プロモーション画像（2048×2732）
│   │   └── promo_1〜6_*.png
│   └── android/                # Google Play 用素材（フィーチャーグラフィック 1024×500・アイコン 512×512）
├── docs/
│   ├── feature-definition.md   # 機能定義書
│   └── store/                  # ストア掲載の文案・申告の案・提出前チェックリスト（Issue #123）
├── scripts/
│   └── check_store_metadata.py # ストア掲載文の文字数チェック
├── package.json
├── app.json
└── tsconfig.json
```

## 画面遷移

```
SetupScreen（初期画面）
  ├── → GameScreen（ゲーム開始 / 中断ゲーム再開）
  │       ├── 中断 → SetupScreen
  │       └── 終了 → SetupScreen
  ├── → PastGamesScreen（過去のゲームを見る）
  │       └── → GameScreen（読み取り専用モード・共有機能付き）
  ├── ゲームを取り込む（セッションコードで参加）
  │       └── → GameScreen（閲覧・履歴に保存）
  └── 使い方ガイド（？アイコンからモーダル表示）
```

### SetupScreen の構成

```
┌─────────────────────────┐
│  🀄 麻雀                │  [? 使い方]
│  スコアシートモバイル     │
├─────────────────────────┤
│  新規ゲーム              │
│  ├── 3人麻雀 / 4人麻雀   │
│  ├── プレイヤー名入力     │
│  └── [ゲーム開始]        │
├─────────────────────────┤
│  その他                  │
│  ├── [過去のゲームを見る] │
│  └── [ゲームを取り込む]   │
└─────────────────────────┘
```

## データベース設計

### gamesテーブル
| カラム名 | 型 | 説明 |
|---------|-----|------|
| id | INTEGER | 主キー（自動採番） |
| player_count | INTEGER | プレイヤー数（3または4） |
| start_date | TEXT | ゲーム開始日（YYYY/MM/DD） |
| created_at | INTEGER | 作成日時（UnixTime） |
| finished | INTEGER | 終了フラグ（0: 中断中, 1: 終了） |
| favorite | INTEGER | お気に入りフラグ（0: 通常, 1: お気に入り） |

### scoresテーブル
| カラム名 | 型 | 説明 |
|---------|-----|------|
| id | INTEGER | 主キー（自動採番） |
| game_id | INTEGER | ゲームID（外部キー、CASCADE削除） |
| hanchan | INTEGER | 半荘番号 |
| player_name | TEXT | プレイヤー名 |
| point | INTEGER | ポイント |
| rank | INTEGER | 順位 |
| timestamp | INTEGER | 記録日時（UnixTime） |
| formatted_time | TEXT | 表示用日時（M月D日HH:mm） |

インデックス: `idx_scores_game(game_id)`, `idx_scores_hanchan(game_id, hanchan)`

### chipsテーブル
| カラム名 | 型 | 説明 |
|---------|-----|------|
| id | INTEGER | 主キー（自動採番） |
| game_id | INTEGER | ゲームID（外部キー、CASCADE削除） |
| hanchan | INTEGER | 半荘番号 |
| player_name | TEXT | プレイヤー名 |
| chip_point | INTEGER | チップポイント |
| timestamp | INTEGER | 記録日時（UnixTime） |
| formatted_time | TEXT | 表示用日時（M月D日HH:mm） |

インデックス: `idx_chips_game(game_id)`

### game_playersテーブル
| カラム名 | 型 | 説明 |
|---------|-----|------|
| id | INTEGER | 主キー（自動採番） |
| game_id | INTEGER | ゲームID（外部キー、CASCADE削除） |
| player_name | TEXT | プレイヤー名 |
| sort_order | INTEGER | 表示順序（0, 1, 2, 3） |

インデックス: `idx_game_players_game(game_id)`

### 共有データ形式（ShareGameData v2）

ゲーム共有時にBase64エンコードされるJSONの構造：

| キー | 型 | 説明 |
|------|-----|------|
| v | number | データバージョン（現在: 2） |
| pc | number | プレイヤー数（3または4） |
| d | string | ゲーム開始日（YYYY/MM/DD） |
| p | string[] | プレイヤー名の配列 |
| s | array[] | スコアデータ [半荘番号, プレイヤーインデックス, ポイント] |
| c | array[] | チップデータ [半荘番号, プレイヤーインデックス, チップポイント]（任意） |

※ v1形式（旧フォーマット）のインポートにも後方互換で対応

## 主な機能の実装詳細

### 1. ドラムロール入力UI
- +10/-10ボタンと+1/-1ボタンで増減
- 範囲: -200 〜 +200
- 初期値: 0
- プラス値は緑、マイナス値は赤で色分け表示
- 各入力エリアにリセットボタン（全プレイヤーの値を0に戻す）

### 2. 順位自動判定
- ポイントの高い順に自動判定
- 同点の場合は同順位
- 順位バッジの色分け（金/銀/銅/灰）

### 3. 半荘番号の自動採番
- 半荘削除時、残りの半荘をタイムスタンプ順に自動採番

### 4. 長押し削除
- 履歴行を800ms長押しで削除確認ダイアログ表示
- 半荘行: その半荘のスコアデータとチップデータを削除
- チップ行: そのチップ移動のみを削除
- 過去ゲーム閲覧時は長押し無効（読み取り専用）

### 5. ゲーム中断・再開
- ゲーム中に「中断」ボタンで中断（確認ダイアログあり）
- セットアップ画面に中断中のゲーム一覧を表示
- タップで中断ゲームを再開
- 新規ゲーム開始時に中断中ゲームを自動終了（確認ダイアログあり）

### 6. 過去のゲーム閲覧
- 終了済みゲームの一覧表示（日付・人数・プレイヤー名・半荘数）
- タップで読み取り専用モードで詳細表示
- 「選択」ボタンで複数選択してまとめて削除（お気に入りは「お気に入りのため削除不可」と表示され選択不可）
- ゲストとして閲覧した対局（有効期限内）も一覧に表示され、コード入力なしで閲覧モードに再入室できる
- ☆ でお気に入り登録（最大20件。上限に達しているときは「お気に入りは最大20件です」と表示して登録しない）
- お気に入りを含めて合計最大100件まで保存し、超えたらお気に入り以外の古いものから自動削除（お気に入りは削除対象外）
- 一覧の末尾の「保存データをクリア」で全データを削除

### 7. ゲーム共有
- 終了したゲームを6桁の数字のセッションコード（有効期限48時間）で共有（「共有」→「コードで共有」）
- OS標準の共有シートを利用した送信（コードとリンク `mahjong-score://live?code=…`）
- 受け取った側は「ゲームを取り込む」にコードを入力して閲覧し、履歴に保存
- コンパクトなデータ形式（短縮キー使用：v, pc, d, p, s, c）
- 旧来の静的共有コード（Base64）は廃止

### 8. 使い方ガイド
- セットアップ画面右上の「？」アイコンから表示
- 7枚のスライド構成（ボタン操作）
  1. ゲームの始め方
  2. スコアの記録（途中のプレイヤー名変更を含む）
  3. チップの記録
  4. ゲームの中断・終了
  5. リアルタイム共有
  6. 閲覧モード（参加する側）
  7. 過去のゲームと共有
- 各スライドにアプリ画面のミニチュアモックアップを表示
- ドットインジケーターによる現在位置の表示
- 前へ/次へ/閉じるボタンによるナビゲーション

### 9. データ永続化
- SQLiteデータベースにローカル保存
- アプリを閉じてもデータが保持される
- CASCADE削除で整合性を保証
- マイグレーション対応（finishedカラムの追加）

### 10. 期限切れセッションの掃除
リアルタイム共有のセッション（Firestore `sessions/{code}`）は作成から48時間で期限切れになるが、Firebase は無料の Spark プランのため TTL ポリシーによる自動削除が使えない。そこで GitHub Actions で定期的に掃除する（Issue #102）。

- スクリプト: `scripts/cleanup-expired-sessions.mjs`（`expiresAt` が実行時刻より前の文書だけを500件ずつバッチ削除。`expiresAt` が未来の文書には触らない）
- ワークフロー: `.github/workflows/cleanup-expired-sessions.yml`
  - **毎月1日 03:00 UTC に自動実行**（本削除）
  - Actions 画面の「Run workflow」から**手動実行も可能**。`dry_run`（デフォルト true）にチェックが入っていれば削除せず、対象件数と対象コード一覧をログに出すだけ
- **必要な GitHub Secrets**: `FIREBASE_SERVICE_ACCOUNT` … Firebase サービスアカウントキー（JSON の中身をそのまま登録）
  - Firebase コンソール → プロジェクトの設定 → サービスアカウント →「新しい秘密鍵を生成」で取得し、リポジトリの Settings → Secrets and variables → Actions に登録する

## バリデーション

### プレイヤー名
- 必須入力
- 最大6文字

### ポイント入力
- 全員0点の場合は記録不可
- 合計が±0でない場合は記録不可
- 範囲: -200 〜 +200

### チップ移動
- 全員0点の場合は記録不可
- 合計が±0でない場合は記録不可
- 範囲: -200 〜 +200

## テスト

jest で 2 種類のテストを実行します（設定は `jest.config.js` の `projects`）。

| プロジェクト | 対象 | 環境 |
| --- | --- | --- |
| `unit` | `__tests__/**/*.test.ts`（ユーティリティ・ディープリンク・ライブ共有などのロジック） | ts-jest / node |
| `components` | `__tests__/**/*.test.tsx`（画面操作のテスト） | jest-expo / React Native Testing Library |

```bash
# すべてのテスト
npm test

# ロジックのテストのみ
npm run test:unit

# 画面操作（コンポーネント）のテストのみ
npm run test:components
```

画面操作のテストでは、ネイティブ／外部依存を `jest.setup.components.ts` でモックしています。

- `expo-sqlite`: `__tests__/support/sqliteMock.ts` で sql.js（純 JS 版 SQLite）のインメモリ DB に置き換え、`database.ts` の SQL をそのまま実行します。DB はテストごとに空に戻ります。
- `firebase.ts`（リアルタイム共有）: 通信しないモックに置き換えます。
- `react-native-safe-area-context`: ライブラリ同梱の jest 用モックを使います。

## ビルド

### Android APKビルド
```bash
eas build --platform android --profile preview
```

### iOS IPAビルド
```bash
eas build --platform ios --profile preview
```

## ライセンス

MIT License

## 作成者

Claude (Anthropic)
