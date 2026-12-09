// 最初の画面。名前を入れて、ゲームを作るか、ゲームIDを入れて参加する。最後に入ったゲームがあれば、そこに戻ることもできる

import { useState } from 'react';

import { Panel } from '../../components/Panel.tsx';
import { TextField } from '../../components/TextField.tsx';
import { loadLastSession, type Session } from '../../session.ts';
import { CreateGameForm } from './CreateGameForm.tsx';
import { JoinGameForm } from './JoinGameForm.tsx';
import { ResumeGameButton } from './ResumeGameButton.tsx';

export function Entrance({ onEnter }: { onEnter: (session: Session) => void }) {
  // 名前は作るときも参加するときも使うので、ここで持つ
  const [name, setName] = useState('');
  const [lastSession] = useState(loadLastSession);

  return (
    <div className="screen">
      <h1 className="brand">エンジニア人狼</h1>
      {lastSession !== null && <ResumeGameButton session={lastSession} onEnter={onEnter} />}
      <Panel>
        <TextField label="名前" value={name} onChange={setName} autoComplete="nickname" />
      </Panel>
      <Panel>
        <CreateGameForm name={name} onEnter={onEnter} />
      </Panel>
      <Panel>
        <JoinGameForm name={name} onEnter={onEnter} />
      </Panel>
    </div>
  );
}
