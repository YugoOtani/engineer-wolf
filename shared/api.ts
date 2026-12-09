// サーバーとブラウザで共有する API の型。型だけを置く。

/** POST /api/games */
export interface CreateGameRequest {
  name: string;
}

export interface CreateGameResponse {
  gameId: string;
}

export interface ErrorResponse {
  error: string;
}
