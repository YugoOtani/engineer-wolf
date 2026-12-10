import { useState } from 'react';
import { api, authHeaders, type GameCommand } from '../../api.ts';
import type { Session } from '../../session.ts';

export function useGameCommand(session: Session, turn: number, onChanged: () => void) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function send(command: GameCommand): Promise<boolean> {
    setPending(true);
    try {
      const response = await api.games[':gameId'].commands.$post({
        param: { gameId: session.gameId }, header: authHeaders(session), json: { turn, command },
      });
      setError(response.ok ? null : (await response.json()).error);
      if (response.ok) onChanged();
      return response.ok;
    } finally {
      setPending(false);
    }
  }

  return { send, pending, error };
}
