// ゲーム中の画面の枠。見出し（スプリントとフェーズ）、フェーズの並び、各フェーズの中身を縦に並べる。
// 鍵ボタンを押すと、自分だけの情報（役職、仕込み、通知）を画面いっぱいに出す。のぞき見されても、表の画面からは正体が分からない

import { useState, type ReactNode } from 'react';

import type { PrivateView, SharedView } from '../../api.ts';
import { GameHeader } from './GameHeader.tsx';
import { PhaseNav } from './PhaseNav.tsx';
import { PrivateSheet } from './PrivateSheet.tsx';

interface Props {
  shared: SharedView;
  /** 自分だけの情報。null なら鍵ボタンを出さない（終わったあとは全員の役職を公開するので要らない） */
  me: PrivateView | null;
  phaseLabel: string;
  /** 見出しの右に出す進み具合（「提出 3/6」など） */
  status?: ReactNode;
  /** ゲームから抜けたあとに呼ぶ（最初の画面に戻るため） */
  onLeave: () => void;
  children: ReactNode;
}

export function GameScreen({ shared, me, phaseLabel, status, onLeave, children }: Props) {
  const [privateOpen, setPrivateOpen] = useState(false);

  return (
    <div className="screen">
      <GameHeader
        sprint={shared.sprint}
        sprintCount={shared.sprintCount}
        phaseLabel={phaseLabel}
        status={status}
        onOpenPrivate={me === null ? undefined : () => setPrivateOpen(true)}
      />
      <PhaseNav phase={shared.phase} />
      {children}
      {me !== null && privateOpen && (
        <PrivateSheet me={me} commits={shared.commits} onClose={() => setPrivateOpen(false)} onLeave={onLeave} />
      )}
    </div>
  );
}
