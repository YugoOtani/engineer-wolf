// 最初の画面。名前を入れて、ゲームを作るか、ゲームIDを入れて参加する。最後に入ったゲームがあれば、そこに戻ることもできる

import { useState } from 'react';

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
    <>
      {lastSession !== null && <ResumeGameButton session={lastSession} onEnter={onEnter} />}
      <TextField label="名前" value={name} onChange={setName} />
      <CreateGameForm name={name} onEnter={onEnter} />
      <JoinGameForm name={name} onEnter={onEnter} />
    </>
  );
}
