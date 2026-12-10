// 開始前の待合室。ゲームIDと参加者を大きく出す。ルールは出さず、ホストには「ルールを変更」でルールの画面を開かせる。
// ホストにはゲームを始めるボタンも出す。始めるボタンと抜けるボタンは画面の下に固定する

import { useState } from 'react';

import type { SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';
import { LeaveGameButton } from './LeaveGameButton.tsx';
import { PlayerList } from './PlayerList.tsx';
import { RulesScreen } from './RulesScreen.tsx';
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
  const [editingRules, setEditingRules] = useState(false);
  const isHost = shared.hostId === session.playerId;
  if (isHost && editingRules) {
    return <RulesScreen session={session} shared={shared} onChanged={onChanged} onBack={() => setEditingRules(false)} />;
  }
  return (
    <div className="screen">
      <header className="lobby-head">
        <span className="lobby-label">ゲームID</span>
        <span className="game-id">{shared.gameId}</span>
      </header>
      <PlayerList players={shared.players} hostId={shared.hostId} myId={session.playerId} />
      <div className="screen-spacer" />
      <div className="screen-bottom lobby-actions">
        {isHost ? <>
          <button type="button" className="button-quiet" onClick={() => setEditingRules(true)}>ルールを変更</button>
          <StartGameButton session={session} onStarted={onChanged} />
        </> : <p className="lobby-waiting">ホストが始めるのを待っています</p>}
        <LeaveGameButton session={session} onLeave={onLeave} />
      </div>
    </div>
  );
}
