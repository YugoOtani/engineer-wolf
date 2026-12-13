// 参加中のゲーム。状態を取り、進行段階に合った画面を出す

import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { Loading } from '../../components/Loading.tsx';
import type { Session } from '../../session.ts';
import { ChatProvider } from './ChatProvider.tsx';
import { LeaveButton } from './LeaveButton.tsx';
import { PhaseScreen } from './PhaseScreen.tsx';
import { SprintTransition } from './SprintTransition.tsx';
import { useGameState } from './useGameState.ts';

export function InGame({ session, onLeave }: { session: Session; onLeave: () => void }) {
  const { state, error, reload } = useGameState(session);

  if (state !== null) {
    const chatting = state.shared.phase !== 'LOBBY' && state.shared.phase !== 'FINISHED';
    return (
      <ChatProvider session={session} shared={state.shared} me={state.private} chatting={chatting} onChanged={reload}>
        <PhaseScreen session={session} state={state} onChanged={reload} onLeave={onLeave} />
        {/* フェーズごとの画面の上に重ねる。フェーズが変わっても作り直さない */}
        {chatting && <SprintTransition shared={state.shared} me={state.private} session={session} />}
        {/* 取り直しやつなぎ直しに失敗したときは、画面はそのままにして、上にエラーを重ねる */}
        {error !== null && (
          <div className="floating-error">
            <ErrorMessage message={error} />
          </div>
        )}
      </ChatProvider>
    );
  }
  // 取れなかったときはエラーと、最初の画面に戻るボタンを出す（ゲームが見つからないときなど）
  return (
    <div className="screen">
      {error === null ? <Loading /> : <ErrorMessage message={error} />}
      {error !== null && (
        <div className="screen-bottom">
          <LeaveButton onLeave={onLeave} />
        </div>
      )}
    </div>
  );
}
