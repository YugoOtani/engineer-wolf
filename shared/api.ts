// サーバーとブラウザで共有する型。型だけを置く。
// 各 API のリクエストとレスポンスの型は backend/src/handler/main.ts の AppType から hc が自動で決めるので、ここには書かない。

export interface ErrorResponse {
  error: string;
}
