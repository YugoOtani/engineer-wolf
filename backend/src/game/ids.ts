// ゲームID、プレイヤーID、トークンの作り方。テストでは固定の値を返すものに差し替える。
// crypto は Node.js、ブラウザ、Workers のどれにもあるグローバルを使う（node:crypto は使わない）。

export interface IdGenerator {
  gameId(): string;
  playerId(): string;
  token(): string;
}

// 口頭で伝えやすいように、見間違えやすい文字（0 と O、1 と I と L）を除く
const GAME_ID_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const GAME_ID_LENGTH = 6;

function randomGameId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(GAME_ID_LENGTH));
  // 256 は 31 で割り切れないので文字の出方がわずかに偏るが、ゲームIDなので気にしない
  return Array.from(bytes, (b) => GAME_ID_CHARS[b % GAME_ID_CHARS.length]).join('');
}

export const randomIds: IdGenerator = {
  gameId: randomGameId,
  playerId: () => crypto.randomUUID(),
  token: () => crypto.randomUUID(),
};
