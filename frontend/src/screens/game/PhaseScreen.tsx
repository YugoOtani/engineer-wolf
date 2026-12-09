// 進行段階に合った画面を出す

import type { Session } from '../../session.ts';
import { Development } from '../development/Development.tsx';
import { Lobby } from '../lobby/Lobby.tsx';
import { Result } from '../result/Result.tsx';
import { Retro } from '../retro/Retro.tsx';
import type { GameState } from './useGameState.ts';

interface Props {
  session: Session;
  state: GameState;
  /** ゲームの状態を変えたあとに呼ぶ（取り直すため） */
  onChanged: () => void;
  /** ゲームから抜けたあと（最初の画面に戻るとき）に呼ぶ */
  onLeave: () => void;
}

export function PhaseScreen({ session, state, onChanged, onLeave }: Props) {
  switch (state.shared.phase) {
    case 'LOBBY':
      return <Lobby session={session} shared={state.shared} onChanged={onChanged} onLeave={onLeave} />;
    case 'DEVELOPMENT':
      return (
        <Development session={session} shared={state.shared} me={state.private} onChanged={onChanged} onLeave={onLeave} />
      );
    case 'RETRO':
      return <Retro session={session} shared={state.shared} me={state.private} onChanged={onChanged} onLeave={onLeave} />;
    case 'FINISHED':
      return <Result session={session} shared={state.shared} onLeave={onLeave} />;
  }
}
