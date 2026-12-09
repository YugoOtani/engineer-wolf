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
backend/src/handler.ts             API のルート定義（Hono）。実行環境に依存するものは置かない
backend/src/main.ts                Node.js で起動する入口。API と frontend/dist/ を配信する
backend/src/game/game.ts           ゲームの本体（Game クラス）。HTTP のことは知らない
backend/src/game/ids.ts            ゲームID、プレイヤーID、トークンの本物の作り方
backend/src/repository/store.ts    ゲームをメモリ上に持つ（サーバー1台が前提）
backend/src/types/result.ts        Result（成功か失敗かを値で返す）
backend/src/types/credentials.ts   本人だと名乗るための情報（gameId、playerId、token）
backend/src/types/ids.ts           ID の作り方の型（テストでは固定の値を返すものに差し替える）
backend/test/                      テスト（node:test）。src/ と同じ構成。API のテストは HTTP サーバーなしで app.request() で呼ぶ
frontend/src/api.ts                API のクライアント（hc）。型は handler.ts の AppType から決まる
frontend/src/App.tsx               画面（React）
frontend/vite.config.ts            開発サーバーの設定（/api を backend へ中継）
shared/api.ts                      frontend と backend で共有する型
```

API のリクエストとレスポンスの型は `handler.ts` に書いたルートから決まり、frontend で `api.games.$post(...)` と呼ぶと型が付きます。
エラーのレスポンスも型に乗せるには、`c.json(..., 400)` のようにステータスを数値で書きます（省略すると `res.ok` で型が絞り込めない）。

## API

| メソッド | パス | 内容 |
|---|---|---|
| POST | `/api/games` | ゲームを作る `{ name }` → `{ gameId, playerId, token }`。作った人がホストになる |
