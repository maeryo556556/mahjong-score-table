# プライバシーポリシーの準備（Issue #123）

## 結論

- リポジトリには、プライバシーポリシーの文書も、その公開 URL の記録もありませんでした（`README.md`・`docs/`・`app.json` を確認）。
- App Store に掲載中のため、App Store Connect にはプライバシーポリシーの URL がすでに登録されているはずです。その URL と内容はリポジトリの外にあるため、要確認です。すでに公開しているページがあれば、そのページを下の文案と照らし合わせて更新してください。
- 文案: [privacy-policy-ja.md](privacy-policy-ja.md)。コードと依存パッケージから確認したデータの扱い（下表）だけをもとに書いています。
- まだ公開していません。下の「公開の手順」の URL は予定であり、公開済みの URL ではありません。

## 文案の根拠（コードで確認した内容）

| 内容 | 確認した場所 |
| --- | --- |
| 対局の記録は端末内の SQLite に保存する | `database.ts`（`games`・`scores`・`chips`・`game_players`・`joined_sessions` テーブル） |
| 匿名の利用者 ID を端末内に保存する | `firebase.ts`（`expo-sqlite/kv-store` で Firebase Auth の状態を保存） |
| 共有したときだけ Firestore の `sessions/{code}` に送信する。送る項目は `data`・`hostUid`・`createdAt`・`updatedAt`・`expiresAt`・`ended` | `liveSession.ts` の `buildSessionDoc`、`firestore.rules` |
| `data` の中身はプレイヤー数・対局日・プレイヤー名・点数・チップ | `README.md` の「共有データ形式（ShareGameData v2）」 |
| 共有を始める側も閲覧する側も匿名認証でサインインする | `liveSession.ts`（`issue`・`push`・`end`・`join` で `getUid()` を呼ぶ） |
| コードを知っていれば閲覧でき、一覧は取れない。書き込みは共有を始めた本人だけ | `firestore.rules` |
| 有効期限は 48 時間 | `liveSession.ts` の `SESSION_TTL_MS` |
| 期限切れのデータを月に 1 回削除する | `.github/workflows/cleanup-expired-sessions.yml`・`scripts/cleanup-expired-sessions.mjs` |
| 広告・解析・クラッシュレポートの SDK はない | `package.json` の依存パッケージ。`firebase` パッケージのうち使っているのは `app`・`auth`・`firestore` だけ（`analytics` などは読み込んでいない） |

## 公開前の確認事項（要確認）

1. 運営者の名前、連絡先、制定日（文案の「要記入」）。
2. Firestore のロケーション（Firebase コンソール →「プロジェクトの設定」）。文案 6 章の「サーバーの所在国・地域」に書きます。日本以外の場合は、個人情報保護法の「外国にある第三者」への提供にあたらないかを確認します。
3. 期限切れセッションの掃除が実際に動いているか。GitHub Secrets の `FIREBASE_SERVICE_ACCOUNT` が登録され、Actions の「cleanup-expired-sessions」が毎月成功しているかを確認します。動いていない場合は、文案 5 章の「月に 1 回」を直します。
4. 匿名の利用者 ID（Firebase Authentication の匿名アカウント）の保存期間。今のままでは削除されずに残ります。そのまま残すのか、自動削除を設定するのかを決めて、文案 5 章に書きます。
5. Firebase 側でのアクセスログ（IP アドレスなど）の扱い。アプリのコードからは分からないため、Firebase の説明を確認します。
6. 有効期限の前に削除してほしいという連絡を受けたときの対応方法（Firebase コンソールから該当コードの文書を消すなど）。
7. App Store Connect に登録しているプライバシーポリシーの URL と内容（すでにあれば、それを更新するのか、新しい URL に替えるのか）。

## 公開の手順（案）

GitHub Pages で公開する場合の手順です。このリポジトリは公開リポジトリなので、無料で GitHub Pages を使えます。この PR では Pages の設定もデプロイもしていません。

1. 上の確認事項を済ませ、`docs/store/privacy-policy-ja.md` の「要記入」を埋めて、main にマージします。冒頭の `<!-- -->` のコメントは消します。
2. GitHub のリポジトリの Settings → Pages を開き、Source を「Deploy from a branch」、Branch を `main`、フォルダを `/docs` にして保存します。
   - この設定にすると、`docs/` の下のファイル（`docs/feature-definition.md` など）もすべて公開されます。プライバシーポリシーだけを公開したい場合は、専用のブランチや別のリポジトリを使います。
3. 数分待ってから、次の URL をブラウザで開き、内容が表示されることを確かめます。
   - 予定の URL（未公開）: `https://maeryo556556.github.io/mahjong-score-table/store/privacy-policy-ja.html`
4. 表示を確かめた URL を、App Store Connect（App 情報 → プライバシーポリシー URL）と Play Console（アプリのコンテンツ → プライバシー ポリシー）に登録します。

URL はログインなしで誰でも開けること、PDF ではないこと、アプリ名と運営者が書かれていることが、Google Play の要件です。
