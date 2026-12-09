// 振り返り（§9 Phase 6）。このスプリントの結果（各領域が進んだ分と、このスプリントのコミット）を見て話し合い、準備完了にする。
// 全員がそろうとサーバーがスプリントを終え、次のスプリントの開発フェーズに進む（最終スプリントならリリース判定をして終わる）

import type { PrivateView, SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';
import { MyInjections } from '../game/MyInjections.tsx';
import { MyRole } from '../game/MyRole.tsx';
import { Notices } from '../game/Notices.tsx';
import { ReadyButton } from './ReadyButton.tsx';
import { ReadyStatus } from './ReadyStatus.tsx';
import { SprintCommits } from './SprintCommits.tsx';
import { SprintProgress } from './SprintProgress.tsx';

interface Props {
  session: Session;
  shared: SharedView;
  me: PrivateView;
  /** ゲームの状態を変えたあとに呼ぶ（取り直すため） */
  onChanged: () => void;
}

export function Retro({ session, shared, me, onChanged }: Props) {
  const ready = shared.players.find((p) => p.id === session.playerId)?.ready ?? false;
  return (
    <>
      <p>ゲームID: {shared.gameId}</p>
      <p>
        スプリント {shared.sprint} / {shared.sprintCount}・振り返り
      </p>
      <MyRole role={me.role} />
      <MyInjections ids={me.injectedCommitIds} commits={shared.commits} />
      <Notices notices={me.notices} />
      <SprintProgress areas={shared.areas} progress={shared.progress} sprint={shared.sprint} />
      <SprintCommits commits={shared.commits} players={shared.players} sprint={shared.sprint} />
      <ReadyButton
        session={session}
        ready={ready}
        isLastSprint={shared.sprint === shared.sprintCount}
        onChanged={onChanged}
      />
      <ReadyStatus players={shared.players} myId={session.playerId} />
    </>
  );
}
