// 画面の切り替えだけを行う。参加中のゲームの情報（session）を持ち、保存も行う

import { useState } from 'react';

import { Entrance } from './screens/entrance/Entrance.tsx';
import { InGame } from './screens/game/InGame.tsx';
import { loadSession, saveSession, type Session } from './session.ts';

export function App() {
  const [session, setSession] = useState<Session | null>(loadSession);

  // ゲームに入るとき（作成・参加・戻る）と抜けるときに呼ぶ。
  // state と保存先（session.ts）を必ず一緒に書き換え、リロード後も同じ画面に戻れるようにする。
  // null を渡すと抜けたことになり、入口の画面に戻る
  function changeSession(next: Session | null) {
    saveSession(next);
    setSession(next);
  }

  if (session === null) return <Entrance onEnter={changeSession} />;
  return <InGame session={session} onLeave={() => changeSession(null)} />;
}
