// 参加用のリンク。ゲームIDをURLのクエリ（?join=ゲームID）に載せ、開いた人の参加フォームにIDを入れておく

const JOIN_PARAM = 'join';

/** gameId のゲームに参加するためのリンク。いま開いているページと同じ場所を指す */
export function makeJoinLink(gameId: string): string {
  const url = new URL(window.location.pathname, window.location.origin);
  url.searchParams.set(JOIN_PARAM, gameId);
  return url.toString();
}

/**
 * 開いたURLに載っているゲームIDを取り出し、URLからは消す。
 * 消すのは、参加したあとに抜けて最初の画面に戻ったときや、リロードしたときに、同じIDが入り直さないようにするため
 */
export function takeJoinGameId(): string | null {
  const url = new URL(window.location.href);
  const gameId = url.searchParams.get(JOIN_PARAM);
  if (gameId === null) return null;
  url.searchParams.delete(JOIN_PARAM);
  window.history.replaceState(window.history.state, '', url);
  return normalizeGameId(gameId);
}

/** ゲームIDは大文字だけなので、小文字で書かれていても大文字にする。空なら無いものとする */
function normalizeGameId(gameId: string): string | null {
  const trimmed = gameId.trim().toUpperCase();
  return trimmed === '' ? null : trimmed;
}
