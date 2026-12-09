// 進行段階に合った画面を出す

import type { Session } from '../../session.ts';
import { Development } from '../development/Development.tsx';
import { Lobby } from '../lobby/Lobby.tsx';
import type { GameState } from './useGameState.ts';

interface Props {
  session: Session;
  state: GameState;
  /** ゲームの状態を変えたあとに呼ぶ（取り直すため） */
  onChanged: () => void;
}

export function PhaseScreen({ session, state, onChanged }: Props) {
  switch (state.shared.phase) {
    case 'LOBBY':
      return <Lobby session={session} shared={state.shared} onChanged={onChanged} />;
    case 'DEVELOPMENT':
      return <Development shared={state.shared} me={state.private} />;
  }
}
