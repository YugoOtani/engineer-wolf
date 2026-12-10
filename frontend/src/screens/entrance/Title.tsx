// タイトル画面。ゲームを作るか、参加するかを選ぶ。最後に入ったゲームがあれば、そこに戻ることもできる

import { useState } from 'react';

import { loadLastSession, type Session } from '../../session.ts';
import type { EntranceMode } from './Entrance.tsx';
import { ResumeGameButton } from './ResumeGameButton.tsx';

interface Props {
  onSelect: (mode: EntranceMode) => void;
  onEnter: (session: Session) => void;
}

export function Title({ onSelect, onEnter }: Props) {
  const [lastSession] = useState(loadLastSession);

  return (
    <div className="screen">
      <h1 className="brand">エンジニア人狼</h1>
      <p className="title-tagline">リリースまでに、産業スパイを見つけ出せ。</p>
      <div className="screen-spacer" />
      <div className="screen-bottom">
        <button type="button" className="button-primary" onClick={() => onSelect('create')}>
          ゲームを作る
        </button>
        <button type="button" className="button-secondary" onClick={() => onSelect('join')}>
          ゲームに参加する
        </button>
        {lastSession !== null && <ResumeGameButton session={lastSession} onEnter={onEnter} />}
      </div>
    </div>
  );
}
