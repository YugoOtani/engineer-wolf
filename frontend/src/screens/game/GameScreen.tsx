// ゲーム中の画面の枠。見出し（スプリント）、いまのフェーズ（残り時間と説明、権限のない人とPM）、各フェーズの中身を縦に並べる。
// 鍵ボタンを押すと、自分だけの情報（役職、仕込み、通知）を画面いっぱいに出す。のぞき見されても、表の画面からは正体が分からない。
// ゲームが始まって最初に開いたときは、自分の役職を見せるために自分だけの情報を開いておく。
// まだ見ていない本人宛ての通知が届いたら、鍵ボタンに印を付ける。
// メニューからは、役職一覧と最初の画面に戻るボタンを開く

import { useState, type ReactNode } from 'react';

import type { PrivateView, SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';
import { useStoredValue } from '../../useStoredValue.ts';
import { GameHeader } from './GameHeader.tsx';
import { GameMenu } from './GameMenu.tsx';
import { PhaseStatus } from './PhaseStatus.tsx';
import { PrivateSheet } from './PrivateSheet.tsx';

interface Props {
  shared: SharedView;
  /** 自分だけの情報。null なら鍵ボタンを出さない（終わったあとは全員の役職を公開するので要らない） */
  me: PrivateView | null;
  /** 鍵ボタンの「確かめたか」を、プレイヤーごとに分けて残すために使う */
  session: Session;
  phaseLabel: string;
  /** ゲームから抜けたあとに呼ぶ（最初の画面に戻るため） */
  onLeave: () => void;
  children: ReactNode;
}

export function GameScreen({ shared, me, session, phaseLabel, onLeave, children }: Props) {
  // 本人宛ての通知を何件目まで見たか。-1 は自分だけの情報を一度も開いていない
  const [seen, setSeen] = useStoredValue(`engineer-wolf:notices-seen:${shared.gameId}:${session.playerId}`, -1);
  const [privateOpen, setPrivateOpen] = useState(me !== null && seen < 0);
  const noticeCount = me?.notices.length ?? 0;
  const [menuOpen, setMenuOpen] = useState(false);
  const progress = phaseProgress(shared);

  function closePrivate() {
    setSeen(noticeCount);
    setPrivateOpen(false);
  }

  return (
    <div className="screen">
      <GameHeader
        sprint={shared.sprint}
        sprintCount={shared.sprintCount}
        status={progress && <>{progress.label} <b>{progress.done}/{shared.players.length}</b></>}
        unseenNotices={Math.max(0, noticeCount - Math.max(0, seen))}
        onOpenPrivate={me === null ? undefined : () => setPrivateOpen(true)}
        onOpenMenu={() => setMenuOpen(true)}
      />
      <PhaseStatus shared={shared} phaseLabel={phaseLabel} />
      {children}
      {me !== null && privateOpen && (
        <PrivateSheet me={me} commits={shared.commits} onClose={closePrivate} />
      )}
      {menuOpen && <GameMenu shared={shared} onClose={() => setMenuOpen(false)} onLeave={onLeave} />}
    </div>
  );
}

function phaseProgress(shared: SharedView): { label: string; done: number } | undefined {
  switch (shared.phase) {
    case 'ELECTION':
      return { label: '投票', done: shared.election?.voteCount ?? 0 };
    case 'PLANNING':
    case 'RETRO':
      return { label: '準備', done: shared.players.filter((player) => player.ready).length };
    case 'MANAGEMENT':
      return { label: '確定', done: shared.management?.confirmedCount ?? 0 };
    case 'DEVELOPMENT':
      return { label: '提出', done: shared.players.filter((player) => player.submitted).length };
    case 'RESOLUTION':
      return { label: '確定', done: shared.resolution?.confirmedCount ?? 0 };
  }
}
