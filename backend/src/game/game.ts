// ゲームの本体。今は仮の実装。

export function createGame(hostName: string): { gameId: string } {
  console.log(`createGame: ${hostName}`);
  return { gameId: 'dummy' };
}
