// 参加中のゲームの情報を保存する。リロードしても消えないようにするため。
// localStorage ではなく sessionStorage にするのは、同じブラウザの別タブで別のプレイヤーとして参加できるようにするため

import type { Credentials } from './api.ts';

/** 参加中のゲームの情報。ホストかどうかなどは GET /shared から取るので、ここには持たない */
export type Session = Credentials;

const SESSION_KEY = 'engineer-wolf:session';

export function loadSession(): Session | null {
  const saved = sessionStorage.getItem(SESSION_KEY);
  if (saved === null) return null;
  try {
    return JSON.parse(saved) as Session;
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

/** null を渡すと消す */
export function saveSession(session: Session | null) {
  if (session === null) sessionStorage.removeItem(SESSION_KEY);
  else sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}
