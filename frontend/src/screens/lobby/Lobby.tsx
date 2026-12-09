// 開始前の待合室。ホストにはゲームを始めるボタンを出す

import type { Session } from '../../session.ts';
import { StartGameButton } from './StartGameButton.tsx';

export function Lobby({ session, onLeave }: { session: Session; onLeave: () => void }) {
  return (
    <>
      <p>ゲームID: {session.gameId}</p>
      <p>あなたのID: {session.playerId}</p>
      {session.isHost && <StartGameButton session={session} />}
      <button type="button" onClick={onLeave}>
        最初の画面に戻る
      </button>
    </>
  );
}
