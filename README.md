# エンジニア人狼

ルールは RULE.md を参照。いまは最小の骨格だけで、ここに機能を足していく。

## 動かし方

Node.js 22.18 以上が必要です（`.ts` をビルドせずに直接実行するため）。

```bash
npm install
npm start        # frontend をビルドしてから backend を起動 → http://localhost:3000
npm run typecheck
```

## コードの読み方

```
shared/api.ts            API のリクエスト・レスポンスの型（frontend と backend で共有）
backend/src/app.ts       API のルート定義（Hono）。実行環境に依存するものは置かない
backend/src/server.ts    Node.js で起動する入口。API と frontend/public/ の静的ファイルを配信する
backend/src/game/game.ts ゲームの本体（今は仮）
frontend/src/main.ts     API を呼んで結果を表示する
frontend/public/         index.html。ビルド結果は public/build/ に出る
```

## API

| メソッド | パス | 内容 |
|---|---|---|
| POST | `/api/games` | ゲームを作る `{ name }` → `{ gameId }` |
