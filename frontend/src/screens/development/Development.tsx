// 開発フェーズ（§9 Phase 4）。進捗とコミット履歴を見ながら、手札からカードを1枚出す。
// 全員が出すとサーバーが CI/CD を処理し、振り返り（Retro）に進む

import type { PrivateView, SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';
import { MyInjections } from '../game/MyInjections.tsx';
import { MyRole } from '../game/MyRole.tsx';
import { Notices } from '../game/Notices.tsx';
import { ActionForm } from './ActionForm.tsx';
import { AreaProgress } from './AreaProgress.tsx';
import { CommitLog } from './CommitLog.tsx';
import { MySubmission } from './MySubmission.tsx';
import { SubmissionStatus } from './SubmissionStatus.tsx';

interface Props {
  session: Session;
  shared: SharedView;
  me: PrivateView;
  /** ゲームの状態を変えたあとに呼ぶ（取り直すため） */
  onChanged: () => void;
}

export function Development({ session, shared, me, onChanged }: Props) {
  return (
    <>
      <p>ゲームID: {shared.gameId}</p>
      <p>
        スプリント {shared.sprint} / {shared.sprintCount}・開発フェーズ
      </p>
      <MyRole role={me.role} />
      <MyInjections ids={me.injectedCommitIds} commits={shared.commits} />
      <Notices notices={me.notices} />
      <AreaProgress areas={shared.areas} />
      {me.submission === null ? (
        <ActionForm
          session={session}
          hand={me.hand}
          areas={shared.areas}
          isSpy={me.role === 'SPY'}
          onSubmitted={onChanged}
        />
      ) : (
        <MySubmission submission={me.submission} />
      )}
      <SubmissionStatus players={shared.players} myId={session.playerId} />
      <CommitLog commits={shared.commits} players={shared.players} />
    </>
  );
}
