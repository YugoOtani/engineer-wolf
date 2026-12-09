// 開始前の待合室。ゲームIDと参加者を並べ、ホストにはゲームを始めるボタンを出す。抜けることもできる

import type { SharedView } from '../../api.ts';
import { Panel } from '../../components/Panel.tsx';
import type { Session } from '../../session.ts';
import { LeaveGameButton } from './LeaveGameButton.tsx';
import { PlayerList } from './PlayerList.tsx';
import { StartGameButton } from './StartGameButton.tsx';

interface Props {
  session: Session;
  shared: SharedView;
  /** ゲームの状態を変えたあとに呼ぶ（取り直すため） */
  onChanged: () => void;
  /** ゲームから抜けたあとに呼ぶ（最初の画面に戻るため） */
  onLeave: () => void;
}

export function Lobby({ session, shared, onChanged, onLeave }: Props) {
  const isHost = shared.hostId === session.playerId;
  return (
    <div className="screen">
      <Panel title="ゲームID">
        <p className="game-id">{shared.gameId}</p>
      </Panel>
      <PlayerList players={shared.players} hostId={shared.hostId} myId={session.playerId} />
      <div className="screen-spacer" />
      <div className="screen-bottom">
        {isHost && <StartGameButton session={session} onStarted={onChanged} />}
        <LeaveGameButton session={session} onLeave={onLeave} />
      </div>
    </div>
  );
}
