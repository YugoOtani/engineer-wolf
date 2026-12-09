# エンジニア人狼

ルールは RULE.md を参照。いまは最小の骨格だけで、ここに機能を足していく。

## 動かし方

Node.js 22.18 以上が必要です（backend の `.ts` をビルドせずに直接実行するため）。

```bash
npm install
npm start        # frontend をビルドしてから backend を起動 → http://localhost:3000
npm run typecheck
npm test         # ゲームのロジックと API のテスト（node:test）
```

開発中は2つのターミナルで起動します。画面は保存するとすぐ反映され、`/api` は Vite が backend へ中継します。

```bash
npm run dev -w backend    # http://localhost:3000（ファイルを保存すると再起動）
npm run dev -w frontend   # http://localhost:5173 ← こちらを開く
```

## コードの読み方

```
backend/src/handler/main.ts        API の入口（Hono）。リソースごとのルートを app.route() でつなぐ。実行環境に依存するものは置かない
backend/src/handler/games.ts       /api/games の下のルートとハンドラ、本文の検証
backend/src/handler/common.ts      リソースをまたいで使うもの（認証ヘッダーの検証、エラー応答、キャッシュさせないミドルウェア）
backend/src/main.ts                Node.js で起動する入口。API と frontend/dist/ を配信する
backend/src/game/game.ts           ゲームの本体（Game クラス）。参加・本人の確認・開始（ゲームの準備）・カードの提出・振り返りの準備完了・スプリントの進行。HTTP のことは知らない
backend/src/game/roles.ts          役職と、その割り当て（§4）
backend/src/game/areas.ts          開発領域と必要工数（§3）
backend/src/game/cards.ts          アクションカード、手札の枚数、カードの抽選（§7）、提出した行動（選んだ行動と実行される行動）
backend/src/game/cicd.ts           CI/CD（§9 Phase 5）。実装1回の処理（進捗とバグの発生）と、コミット履歴の1件
backend/src/game/release.ts        リリース判定（§12）
backend/src/game/view.ts           何を誰に見せるか（§10）。共有データ（全員に同じ）と個人データ（本人だけ）を作る。レスポンスに出す状態は必ずここを通す
backend/src/game/ids.ts            ゲームID、プレイヤーID、トークンの本物の作り方
backend/src/repository/store.ts    ゲームの保存と取り出しだけ。今はメモリ上に持つ（サーバー1台が前提）
backend/src/service/game-service.ts  操作の手順（ID を作る、store から取り出す、ルールを当てはめる、保存する）
backend/src/util/shuffle.ts        並びのシャッフル（乱数は外から渡す）
backend/src/util/pubsub.ts         キーごとの購読と通知（PubSub）。購読者には何も渡さない。ゲームの変化の通知（SSE）に使う
backend/src/util/presence.ts       グループごとに、いまつながっているメンバーを数える（Presence）。SSE でつながっているプレイヤーを数えるのに使う
backend/src/types/result.ts        Result（成功か失敗かを値で返す）
backend/src/types/credentials.ts   本人だと名乗るための情報（gameId、playerId、token）
backend/src/types/ids.ts           ID の作り方の型（テストでは固定の値を返すものに差し替える）
backend/src/types/random.ts        乱数の型（本物は Math.random。テストでは固定の値を返すものに差し替える）
backend/test/                      テスト（node:test）。src/ と同じ構成。API のテストは HTTP サーバーなしで app.request() で呼ぶ
frontend/src/api.ts                API のクライアント（hc）と、認証ヘッダーを作る authHeaders。型は handler/main.ts の AppType から決まる
frontend/src/session.ts            参加中のゲームの情報（Session）の保存と読み出し。タブごとの分（sessionStorage）と、最後に入ったゲーム（localStorage）
frontend/src/sse.ts                SSE の本文を読む（readEvents）。ヘッダーで本人を確かめるため EventSource は使わない
frontend/src/App.tsx               画面の切り替えだけ
frontend/src/screens/<画面>/       画面と、その画面だけで使う部品（entrance/: 作成・参加・最後に入ったゲームに戻る、lobby/: 開始前の待合室と抜けるボタン、game/: 参加中のゲームの状態を取って画面を切り替える・ゲーム中の画面の枠（見出し、フェーズの並び、鍵ボタンで開く自分だけの情報）・ブランチ風の進捗とコミットグラフ、development/: 開発フェーズでカードを出す質問（アクション→出し先→仕込み→提出）、retro/: スプリントごとの結果（S1〜で切り替え）と準備完了、result/: リリース判定の結果と、終わったあとに公開する役職とバグの履歴）
frontend/src/labels.ts             役職・陣営・開発領域・カードの画面上の名前と説明
frontend/src/commitText.ts         コミットを git 風に見せる文字列（番号から作る7桁のハッシュ、feat(frontend): 通常実装 +1 のようなメッセージ）
frontend/src/styles.css            画面全体の見た目（UI案 https://claude.ai/artifact/XzEfqGP6FSnwUE8F7PEH1L の「各フェーズ画面」に合わせる）。index.html から読む
frontend/src/components/           ゲームや API を知らない汎用の部品（TextField、ErrorMessage、Loading、Panel、OptionList、QuestionTabs、ReviewList）
frontend/vite.config.ts            開発サーバーの設定（/api を backend へ中継）
shared/api.ts                      frontend と backend で共有する型
```

API のリクエストとレスポンスの型は `handler/` に書いたルートから決まり、frontend で `api.games.$post(...)` と呼ぶと型が付きます。
エラーのレスポンスも型に乗せるには、`c.json(..., 400)` のようにステータスを数値で書きます（省略すると `res.ok` で型が絞り込めない）。

## API

| メソッド | パス | 内容 |
|---|---|---|
| POST | `/api/games` | ゲームを作る `{ name }` → `{ gameId, playerId, token }`。作った人がホストになる |
| POST | `/api/games/:gameId/players` | ゲームに参加する `{ name }` → `{ gameId, playerId, token }`。開始前だけ。同じ名前は不可 |
| DELETE | `/api/games/:gameId/players/me` | ゲームから抜ける → 204。開始前だけ。最後の1人が抜けるとゲームを消す |
| POST | `/api/games/:gameId/start` | ゲームを始める（ホストだけ）→ 204。必要工数を決め、役職・手札3枚・マージ権限を配って、第1スプリントの開発フェーズに入る |
| POST | `/api/games/:gameId/actions` | 手札からカードを1枚出す `{ card, area, injectBug }` → 204。開発フェーズに1スプリント1回だけ。`injectBug: true` は産業スパイだけ。全員が出すと CI/CD を処理して、`phase` が `RETRO`（振り返り）になる |
| POST | `/api/games/:gameId/ready` | 振り返りを終えて準備完了にする → 204。振り返りのあいだだけ。全員がそろうと手札を補充して次のスプリントの開発フェーズに進む。最終スプリントならリリース判定をして `phase` が `FINISHED` になる |
| DELETE | `/api/games/:gameId/ready` | 準備完了を取り消す → 204。振り返りのあいだだけ |
| GET | `/api/games/:gameId/shared` | 全員に同じ内容の状態（参加者だけ）→ `{ gameId, phase, hostId, sprint, sprintCount, players: [{ id, name, connected, canMerge, submitted, ready }], areas: [{ area, required, done }], commits: [{ id, sprint, playerId, card, area, progress }], progress: [{ sprint, areas: [{ area, done }] }], result }`。`connected` は、いま `/events` につないでいるか。`submitted` はこのスプリントのカードを出したか（何を出したかは出さない）。`ready` は振り返りで準備完了にしたか。コミットの `progress` はそのコミットで進んだ工数（必要工数を消化し終わった領域では 0）。`progress` はスプリントごとの CI/CD を終えた時点の進捗（前のスプリントと比べると、そのスプリントで進んだ分が分かる）。残存バグ数と、コミットでバグが入ったかは出さない。`result` は終わるまで `null` で、終わると `{ winner, players: [{ id, role, team }], areas: [{ area, bugs }], bugs: [{ commitId, intentional }] }`（勝った陣営、全員の役職、残存バグ数、バグの発生履歴） |
| GET | `/api/games/:gameId/private` | 本人だけに見せる状態 → `{ role, notices: [{ message }], hand, submission, injectedCommitIds }`。`role` は始まる前は `null`。`submission` はこのスプリントに自分が選んだ行動（まだなら `null`）。`injectedCommitIds` は自分が意図的にバグを混入したコミットの番号（古い順） |
| GET | `/api/games/:gameId/events` | 状態が変わったことを SSE で知らせる（参加者だけ）。`event: changed` を送り、中身は載せない。つないだ直後にも1回送る。参加者がつながったとき・切れたときにも送る。25秒ごとにコメント（`: keep-alive`）を送る |

画面は `/events` につなぎっぱなしにし、`changed` が届くたびに `/shared` と `/private` を取り直します。切れたら1秒から30秒まで間隔を延ばしながらつなぎ直します（401・404 のときはつなぎ直さない）。

画面を開いたときは、SSE を待たずにすぐ `/shared` と `/private` を取ります。

API の応答にはすべて `Cache-Control: no-store` を付け、画面からの通信も `cache: 'no-store'` にしています。ブラウザは、同じ URL への GET が通信中だと次の GET をキャッシュのために待たせることがあり、終わらない `/events` があると同じゲームの2人目以降が止まってしまうためです（個人データをキャッシュに残さないためでもあります）。

本人の確認が要る API には、ヘッダー `X-Player-Id` と `X-Player-Token` を付けます（GET でも同じ形で送れるように、本文ではなくヘッダーにしています）。
エラーは `{ error }` で、ゲームがない 404、本人を確かめられない 401、ルール上できない操作は 400 です。

## 参加中のゲームに戻る

- 画面を開いているか（`/events` につないでいるか）は、参加者一覧に「（オフライン）」と出ます。リロードした人は一瞬だけオフラインになります。
- ロビーの「ゲームから抜ける」は参加者から外れます。ゲームが始まったあとは抜けられず、「最初の画面に戻る」で画面を離れても参加者のままです。
- 同じタブでリロードすると、そのまま同じゲームに戻ります（sessionStorage）。
- タブを閉じたとき、スマホでタブが破棄されたとき、「最初の画面に戻る」を押したときは、最初の画面に「ゲーム XXXXXX に戻る」ボタンが出ます（localStorage に最後に入ったゲームを残しています）。自動では入らないので、同じブラウザの別タブで別のプレイヤーとして参加して試せます。
- サーバーを再起動するとゲームは消えます（メモリに持っているため）。`npm run dev -w backend` は backend のファイルを保存すると再起動するので、遊んでいる途中で保存すると戻れなくなります。
- 同じブラウザで試すときは、タブを5つまでにしてください。HTTP/1.1 ではブラウザが同じサーバーに同時に張る接続が6本までで、タブごとに SSE が1本ずつ占めるため、6つ目のタブの通信が止まります（スマホなど別々の端末なら関係ありません）。

## 仮に決めたこと（RULE.md §13）

| 項目 | 仮の決定 | 場所 |
|---|---|---|
| 退出 | 開始前だけ抜けられる。ホストが抜けたら、残った人のうち最も早く参加した人がホストになる。最後の1人が抜けたらゲームを消す。始まったあとに抜けた人（画面を閉じた人）の扱いは未定 | `backend/src/game/game.ts` の `leave` |
| スプリント数 | ルールの暫定どおり8回 | `backend/src/game/game.ts` の `SPRINT_COUNT` |
| 必要工数の計算係数 | ルールの初期値どおり0.6。3つの領域へ均等に分け、余りはフロントエンド、バックエンドの順に1ずつ足す | `backend/src/game/areas.ts` |
| アクションカードの出現率 | 骨格の段階では通常実装しかないので、いつも通常実装を配る | `backend/src/game/cards.ts` の `drawCards` |
| 手札交換・パスの可否 | 骨格の段階ではパスできない。全員がカードを出すまで待つ（制限時間はあとで足す）。出したカードはあとから変えられない | `backend/src/game/game.ts` の `submit` |
| 必要工数を消化し終わった領域への実装 | 進捗は増えないが、バグは同じように発生しうる | `backend/src/game/cicd.ts` の `implement` |
| CI/CD の処理順・コミット履歴の並び | 出した順ではなく参加した順（出した順だと、誰が迷っていたかが分かるため）。コミット履歴は3つの領域の分を1本にまとめ、各コミットに領域を持たせる | `backend/src/game/game.ts` の `#runCiCd` |
| CI/CD のあと | レトロスペクティブ（§9 Phase 6）に入り、そのスプリントで各領域が進んだ分と、そのスプリントのコミットを見せる。全員が準備完了にしたら、スプリントを終える（§9 Phase 7。手札の補充はここ）。最終スプリントでも振り返りをしてからリリース判定をする。準備完了は全員がそろうまで取り消せる。制限時間はまだないので、全員が押すまで待つ | `backend/src/game/game.ts` の `markReady`、`#endSprint` |
| マージ権限 | 全員が持ったまま（剥奪は PM と管理フェーズを足すときに作る）。CI/CD ではまだ見ない | |
| 参加人数に応じた役職構成 | 骨格の段階では「エンジニア」と「産業スパイ」だけ。産業スパイは参加人数の3分の1（切り捨て、最低1人）。3人から始められる（動作確認しやすくするため。RULE.md の想定は6人以上） | `backend/src/game/roles.ts` の `spyCount`、`MIN_PLAYERS` |
