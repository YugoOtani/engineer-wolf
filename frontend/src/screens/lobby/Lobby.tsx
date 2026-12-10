// 開始前の待合室。ゲームID、参加者、ルール（スプリント数・必要工数・役職の構成）を並べる。
// ホストには設定と、ゲームを始めるボタンを出す。始めるボタンと抜けるボタンは画面の下に固定する

import { useState } from 'react';

import type { SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';
import { GameSettingsSummary } from './GameSettingsSummary.tsx';
import { LeaveGameButton } from './LeaveGameButton.tsx';
import { PlayerList } from './PlayerList.tsx';
import { SettingsForm } from './SettingsForm.tsx';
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
  const [editing, setEditing] = useState(false);
  const isHost = shared.hostId === session.playerId;
  return (
    <div className="screen">
      <header className="lobby-head">
        <span className="lobby-label">ゲームID</span>
        <span className="game-id">{shared.gameId}</span>
      </header>
      <PlayerList players={shared.players} hostId={shared.hostId} myId={session.playerId} />
      <GameSettingsSummary settings={shared.settings} />
      {isHost && (editing ? (
        <SettingsForm session={session} settings={shared.settings} playerCount={shared.players.length}
          onSaved={() => { setEditing(false); onChanged(); }} />
      ) : (
        <button type="button" className="button-quiet" onClick={() => setEditing(true)}>ルールを変える</button>
      ))}
      <div className="screen-spacer" />
      <div className="screen-bottom lobby-actions">
        {isHost ? <StartGameButton session={session} onStarted={onChanged} />
          : <p className="lobby-waiting">ホストが始めるのを待っています</p>}
        <LeaveGameButton session={session} onLeave={onLeave} />
      </div>
    </div>
  );
}
