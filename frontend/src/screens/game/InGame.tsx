// 参加中のゲーム。状態を取り、進行段階に合った画面と、どの段階でも使うボタンを並べる

import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { Loading } from '../../components/Loading.tsx';
import type { Session } from '../../session.ts';
import { LeaveButton } from './LeaveButton.tsx';
import { PhaseScreen } from './PhaseScreen.tsx';
import { useGameState } from './useGameState.ts';

export function InGame({ session, onLeave }: { session: Session; onLeave: () => void }) {
  const { state, error, reload } = useGameState(session);

  return (
    <>
      {state !== null && <PhaseScreen session={session} state={state} onChanged={reload} onLeave={onLeave} />}
      {/* 取れなかったときはエラーだけを出す */}
      {state === null && error === null && <Loading />}
      <ErrorMessage message={error} />
      {/* 開始前はロビーの「ゲームから抜ける」で抜ける。始まったあとは参加者のまま最初の画面に戻る（「戻る」ボタンで戻れる） */}
      {state?.shared.phase !== 'LOBBY' && <LeaveButton onLeave={onLeave} />}
    </>
  );
}
