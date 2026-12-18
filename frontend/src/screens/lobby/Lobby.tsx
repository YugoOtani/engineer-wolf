// 開始前の待合室。ゲームIDと参加者を大きく出す。ゲームIDの下に、参加用のリンクを共有するボタンを置く。ルールは出さず、ホストには右上の歯車でルールの画面を開かせる。
// 抜けるボタンは左上のアイコンにして目立たせない。ホストのゲームを始めるボタンは画面の下に固定する

import { useState } from 'react';

import type { SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';
import { LeaveGameButton } from './LeaveGameButton.tsx';
import { OpenRulesButton } from './OpenRulesButton.tsx';
import { PlayerList } from './PlayerList.tsx';
import { RulesScreen } from './RulesScreen.tsx';
import { ShareJoinLinkButton } from './ShareJoinLinkButton.tsx';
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
    return <RulesScreen session={session} shared={shared} onChanged={onChanged} onClose={() => setEditingRules(false)} />;
  }
  return (
    <div className="screen">
      <div className="lobby-bar">
        <LeaveGameButton session={session} onLeave={onLeave} />
        {isHost && <OpenRulesButton onOpen={() => setEditingRules(true)} />}
      </div>
      <header className="lobby-head">
        <span className="lobby-label">ゲームID</span>
        <span className="game-id">{shared.gameId}</span>
        <ShareJoinLinkButton gameId={shared.gameId} />
      </header>
      <PlayerList players={shared.players} hostId={shared.hostId} myId={session.playerId} />
      <div className="screen-spacer" />
      <div className="screen-bottom lobby-actions">
        {isHost ? <StartGameButton session={session} onStarted={onChanged} />
          : <p className="lobby-waiting">ホストが始めるのを待っています</p>}
      </div>
    </div>
  );
}
