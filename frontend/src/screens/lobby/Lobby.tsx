// 開始前の待合室。参加者を並べ、ホストにはゲームを始めるボタンを出す

import type { SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';
import { PlayerList } from './PlayerList.tsx';
import { StartGameButton } from './StartGameButton.tsx';

interface Props {
  session: Session;
  shared: SharedView;
  /** ゲームの状態を変えたあとに呼ぶ（取り直すため） */
  onChanged: () => void;
}

export function Lobby({ session, shared, onChanged }: Props) {
  return (
    <>
      <p>ゲームID: {shared.gameId}</p>
      <PlayerList players={shared.players} hostId={shared.hostId} myId={session.playerId} />
      {shared.hostId === session.playerId && <StartGameButton session={session} onStarted={onChanged} />}
    </>
  );
}
