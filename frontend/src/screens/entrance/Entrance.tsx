// 入口。まずタイトル画面で作るか参加するかを選び、選んだ方のフォーム（名前は必須）を出す。
// 参加用のリンクから開いたときは、タイトル画面を飛ばし、ゲームIDを入れた参加のフォームを出す

import { useState } from 'react';

import { Panel } from '../../components/Panel.tsx';
import type { Session } from '../../session.ts';
import { CreateGameForm } from './CreateGameForm.tsx';
import { EntranceHeader } from './EntranceHeader.tsx';
import { JoinGameForm } from './JoinGameForm.tsx';
import { Title } from './Title.tsx';

export type EntranceMode = 'create' | 'join';

interface Props {
  /** 参加用のリンクから開いたときのゲームID */
  linkedGameId: string | null;
  onEnter: (session: Session) => void;
}

export function Entrance({ linkedGameId, onEnter }: Props) {
  // 名前は作るときも参加するときも使うので、ここで持つ。タイトルに戻って選び直しても残す
  const [name, setName] = useState('');
  const [mode, setMode] = useState<EntranceMode | null>(linkedGameId === null ? null : 'join');

  if (mode === null) return <Title onSelect={setMode} onEnter={onEnter} />;
  return (
    <div className="screen">
      <EntranceHeader title={mode === 'create' ? 'ゲームを作る' : 'ゲームに参加する'} onBack={() => setMode(null)} />
      <Panel>
        {mode === 'create' ? (
          <CreateGameForm name={name} onNameChange={setName} onEnter={onEnter} />
        ) : (
          <JoinGameForm name={name} initialGameId={linkedGameId ?? ''} onNameChange={setName} onEnter={onEnter} />
        )}
      </Panel>
    </div>
  );
}
