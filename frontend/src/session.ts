// 参加中のゲームの情報を保存する。リロードしても、タブを閉じても、同じゲームに戻れるようにするため。
//
// 2か所に保存する
// - sessionStorage: いま開いているタブで参加中のゲーム。リロードしたら、そのまま同じ画面に戻る。
//   タブごとに分かれるので、同じブラウザの別タブで別のプレイヤーとして参加できる
// - localStorage: 最後に入ったゲーム。タブを閉じても、スマホでタブが破棄されても残る。
//   別タブの人として勝手に入らないよう、自動では入らず、最初の画面の「戻る」ボタンから入る

import type { Credentials } from './api.ts';

/** 参加中のゲームの情報。ホストかどうかなどは GET /shared から取るので、ここには持たない */
export type Session = Credentials;

const SESSION_KEY = 'engineer-wolf:session';
const LAST_SESSION_KEY = 'engineer-wolf:last-session';

/** いま開いているタブで参加中のゲーム */
export function loadSession(): Session | null {
  return read(sessionStorage, SESSION_KEY);
}

/**
 * いま開いているタブで参加中のゲームを保存する。最後に入ったゲームとしても残す。
 * null を渡すと（ゲームを抜けたとき）、このタブの分だけを消す。最後に入ったゲームは、間違えて抜けたときに戻れるよう残す
 */
export function saveSession(session: Session | null) {
  write(sessionStorage, SESSION_KEY, session);
  if (session !== null) write(localStorage, LAST_SESSION_KEY, session);
}

/** 最後に入ったゲーム */
export function loadLastSession(): Session | null {
  return read(localStorage, LAST_SESSION_KEY);
}

/**
 * 最後に入ったゲームが session なら忘れる（抜けた、ゲームがなくなった、本人を確かめられなくなったとき）。
 * localStorage はタブのあいだで共有されるので、別のタブで別の人として入り直していたら、その記録は消さない
 */
export function forgetLastSession(session: Session) {
  if (loadLastSession()?.playerId === session.playerId) write(localStorage, LAST_SESSION_KEY, null);
}

function read(storage: Storage, key: string): Session | null {
  const saved = storage.getItem(key);
  if (saved === null) return null;
  try {
    return JSON.parse(saved) as Session;
  } catch {
    storage.removeItem(key);
    return null;
  }
}

/** null を渡すと消す */
function write(storage: Storage, key: string, session: Session | null) {
  if (session === null) storage.removeItem(key);
  else storage.setItem(key, JSON.stringify(session));
}
