# ストア掲載の素材と文案（Issue #123）

App Store と Google Play の掲載に使う文案・素材・申告の案をまとめたフォルダです。ストアへの入力・提出・公開はしていません。ここにあるのはリポジトリ内での準備までです。

## ファイル

| ファイル | 内容 |
| --- | --- |
| [app-store.md](app-store.md) | App Store の掲載文の ASO 見直し（変更前 → 変更後と理由、文字数、スクリーンショットの並び順と見出しの案） |
| [google-play.md](google-play.md) | Google Play の掲載文・グラフィック素材・掲載項目のチェックリスト |
| [play-console-checklist.md](play-console-checklist.md) | Play Console の入力欄にそのまま貼れる値の一覧、プライバシーポリシーの公開方法の提案、クローズド テスト開始までの残タスク（Issue #128） |
| [android-screenshots.md](android-screenshots.md) | Android のスクリーンショットの撮影チェックリスト |
| [privacy-policy.md](privacy-policy.md) | プライバシーポリシーの準備（根拠・確認事項・公開の手順） |
| [privacy-policy-ja.md](privacy-policy-ja.md) | プライバシーポリシーの文案（未公開） |
| [data-safety.md](data-safety.md) | Google Play のデータ セーフティと App Store の App のプライバシーの回答案 |
| `metadata/app-store/ja/*.txt` | App Store の掲載文（アプリ名・サブタイトル・プロモーションテキスト・キーワード・説明文） |
| `metadata/google-play/ja-JP/*.txt` | Google Play の掲載文（アプリ名・簡単な説明・詳しい説明） |
| `assets/android/feature_graphic.png` | Google Play のフィーチャーグラフィック（1024×500） |
| `assets/android/play_icon_512.png` | Google Play のアプリアイコン（512×512） |

## コマンド

```bash
# 掲載文の文字数を数え、上限を超えていないか確かめる（超えていれば終了コード 1）
python3 scripts/check_store_metadata.py

# Google Play 用の素材を作る（フィーチャーグラフィック・アイコン。実機の撮影画像があればスクリーンショットも）
python3 generate_assets.py --play-only
```

`generate_assets.py` は、ほかの掲載画像と同じく、Node（`npm ci` 済み）と Playwright の Chromium でアプリのアイコンとロゴを書き出してから描きます。

## 提出前チェックリスト

✅ はこの PR で用意したもの、☐ はオーナーの作業・確認が必要なものです。

### 両方のストア

- ✅ 掲載文の案（文字数は `scripts/check_store_metadata.py` で確認済み）
- ☐ 掲載文の案を読み、採用するか決める（特にアプリ名の変更。[app-store.md](app-store.md) の 3 章）
- ☐ プライバシーポリシーの「要記入」を埋め、確認事項を済ませて公開する（[privacy-policy.md](privacy-policy.md)）
- ☐ 公開したプライバシーポリシーの URL を両方のストアに登録する
- ☐ データの申告（データ セーフティ・App のプライバシー）の要確認の項目を決める（[data-safety.md](data-safety.md) の 4 章）
- ☐ サポート用の連絡先（メールアドレス・サポート URL）を決める

### App Store

- ☐ 現在 App Store Connect に登録している掲載文を [app-store.md](app-store.md) の 1 章に書き写し、案と比べる
- ☐ アプリ名を変える場合は、次の版の提出と一緒に変更する（アプリ名とサブタイトルは審査に出す版でしか変えられない。プロモーションテキストはいつでも変えられる）
- ☐ 新しいアプリ名がほかのアプリに使われていないか、App Store Connect で入力して確かめる
- ☐ スクリーンショットの並び順と見出しの案を採用するか決める（並び順は App Store Connect だけで変えられる。見出しを変えるなら `generate_assets.py` で作り直す）
- ☐ 提出する時点で必要なスクリーンショットのサイズを確認する
- ☐ カテゴリ・年齢制限・App のプライバシーの回答が、今の登録内容と食い違っていないか確認する

### Google Play

- ✅ フィーチャーグラフィック（1024×500）
- ✅ アプリアイコン（512×512）
- ☐ Android の実機でスクリーンショットを撮り、`python3 generate_assets.py --play-only` で仕上げる（[android-screenshots.md](android-screenshots.md)）
- ✅ デベロッパー アカウントの本人確認を終える（2026-12-14 完了。事業者ステータスは「非事業者」）
- ☐ 連絡先メールアドレス・カテゴリ・タグを入力する（[google-play.md](google-play.md) の 3 章）
- ☐ アプリのコンテンツ（広告・アクセス権・コンテンツのレーティング・ターゲット ユーザー層・データ セーフティ）を回答する
- ☐ 個人アカウントの場合、製品版の前に必要なクローズド テストの条件を確認する
- ☐ 不要な Android の権限（ストレージ・オーバーレイ）を外すか決める（別の Issue で対応する案）
- ☐ `eas build --platform android --profile production` でビルドし、`eas submit` で internal トラックに出す（`google-service-account.json` が必要）

## 評価依頼（expo-store-review）の導入の検討

Issue #123 の 3 つ目の項目です。この PR ではアプリのコードを変えず、検討の結果だけを書きます。

- 結論: 導入する価値はあります。ただし、別の Issue でアプリのコードとテストを変えて対応することを提案します。
- 出すタイミングの案: ゲーム終了の画面（総合スコアとメダルの表示）を閉じたあと。対局を終えた直後は満足度が高く、操作の途中でもありません。
- 頻度の案: 終了した対局が 3 回以上たまってから。1 回出したら、次の版まで（または 90 日以上）出さない。
- 実装の要点: `StoreReview.isAvailableAsync()` で使えるか確かめてから、`StoreReview.requestReview()` を呼ぶ。iOS も Android も、OS がダイアログの表示回数を制限するため、呼んでも必ず表示されるとは限らない。前回いつ出したかは端末内に保存する。
- 避けること: 起動直後や記録の途中に出すこと。自前の「評価してください」ダイアログで、高い評価の人だけをストアへ案内すること（ストアの規約違反）。

## この PR で決めきれなかったこと

- アプリ名を「麻雀スコアシートモバイル」から「麻雀スコアシート - 点数記録・集計」に変える案は、ブランド名の変更にあたります。ホーム画面の表示名とロゴは変えていません。最終的な判断はオーナーに任せます。
- 「点数計算」という語は、あがり点の計算機能と誤解されるため使いませんでした。キーワードには「計算」だけを入れ、説明文であがり点の計算機能がないことを書きました。
- 掲載画像（iPhone・iPad）は、実際の画面を撮影したものではなくモックアップです。今回は作り直さず、並び順と見出しの案だけを出しました。
- 現在の App Store の掲載文・カテゴリ・プライバシーの回答は、リポジトリにも、この作業環境から開けるところにもありませんでした。そのため、「変更前」は分かる範囲（アプリ名）だけを書いています。
