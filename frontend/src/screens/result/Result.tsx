// ゲームの結果（§12）。リリース判定で勝った陣営と、終わったあとにだけ公開する情報（残存バグ数、全員の役職、バグの履歴）を出す

import type { SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';
import { Branches } from '../game/Branches.tsx';
import { GameScreen } from '../game/GameScreen.tsx';
import { LeaveButton } from '../game/LeaveButton.tsx';
import { AbilityHistory } from './AbilityHistory.tsx';
import { BugHistory } from './BugHistory.tsx';
import { finalRows } from './finalRows.ts';
import { RoleReveal } from './RoleReveal.tsx';
import { Winner } from './Winner.tsx';

interface Props {
  session: Session;
  shared: SharedView;
  onLeave: () => void;
}

export function Result({ session, shared, onLeave }: Props) {
  // 終わったゲームには必ず結果があるが、なければ何も出さない
  if (shared.result === null) return null;
  return (
    <GameScreen shared={shared} me={null} session={session} phaseLabel="リリース判定" onLeave={onLeave}>
      <Winner result={shared.result} />
      <Branches rows={finalRows(shared.areas, shared.result)} />
      <RoleReveal players={shared.players} result={shared.result} myId={session.playerId} />
      <BugHistory commits={shared.commits} players={shared.players} result={shared.result} myId={session.playerId} />
      <AbilityHistory shared={shared} />
      <div className="screen-spacer" />
      <div className="screen-bottom">
        <LeaveButton onLeave={onLeave} primary />
      </div>
    </GameScreen>
  );
}
