// 開発フェーズ（§9 Phase 4）。進捗を見ながら、手札からカードを1枚出す。
// 全員が出したあとの CI/CD（§9 Phase 5）は段階5の続きで足す

import type { PrivateView, SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';
import { ActionForm } from './ActionForm.tsx';
import { AreaProgress } from './AreaProgress.tsx';
import { MyRole } from './MyRole.tsx';
import { MySubmission } from './MySubmission.tsx';
import { Notices } from './Notices.tsx';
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
    </>
  );
}
