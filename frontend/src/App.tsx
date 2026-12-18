// 画面の切り替えだけを行う。参加中のゲームの情報（session）を持ち、保存も行う

import { useState } from 'react';

import { Entrance } from './screens/entrance/Entrance.tsx';
import { takeJoinGameId } from './joinLink.ts';
import { InGame } from './screens/game/InGame.tsx';
import { loadSession, saveSession, type Session } from './session.ts';

export function App() {
  const [session, setSession] = useState<Session | null>(loadSession);
  // 参加用のリンクから開いたときのゲームID。最初に1回だけURLから取り出す
  const [linkedGameId] = useState(takeJoinGameId);

  // ゲームに入るとき（作成・参加・戻る）と抜けるときに呼ぶ。
  // state と保存先（session.ts）を必ず一緒に書き換え、リロード後も同じ画面に戻れるようにする。
  // null を渡すと抜けたことになり、入口の画面に戻る
  function changeSession(next: Session | null) {
    saveSession(next);
    setSession(next);
  }

  if (session === null) return <Entrance linkedGameId={linkedGameId} onEnter={changeSession} />;
  return <InGame session={session} onLeave={() => changeSession(null)} />;
}
