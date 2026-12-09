/** 参加した本人にだけ返す、本人だと名乗るための情報 */
export interface Credentials {
  gameId: string;
  playerId: string;
  token: string;
}
