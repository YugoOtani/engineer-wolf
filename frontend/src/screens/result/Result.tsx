// ゲームの結果（§12）。リリース判定で勝った陣営と、終わったあとにだけ公開する情報を出す

import type { SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';
import { BugHistory } from './BugHistory.tsx';
import { FinalAreas } from './FinalAreas.tsx';
import { RoleReveal } from './RoleReveal.tsx';
import { Winner } from './Winner.tsx';

export function Result({ session, shared }: { session: Session; shared: SharedView }) {
  // 終わったゲームには必ず結果があるが、なければ何も出さない
  if (shared.result === null) return null;
  return (
    <>
      <p>ゲームID: {shared.gameId}</p>
      <Winner result={shared.result} />
      <FinalAreas areas={shared.areas} result={shared.result} />
      <RoleReveal players={shared.players} result={shared.result} myId={session.playerId} />
      <BugHistory commits={shared.commits} players={shared.players} result={shared.result} />
    </>
  );
}
