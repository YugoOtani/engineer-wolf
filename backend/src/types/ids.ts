// ゲームID、プレイヤーID、トークンの作り方の型。本物は game/ids.ts の randomIds、テストでは固定の値を返すものに差し替える。

export interface IdGenerator {
  gameId(): string;
  playerId(): string;
  token(): string;
}
