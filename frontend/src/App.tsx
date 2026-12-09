import { useState, type FormEvent } from 'react';

import { api } from './api.ts';

interface Credentials {
  gameId: string;
  playerId: string;
  token: string;
}

interface Session extends Credentials {
  /** 自分が作ったゲームか。段階3で GET /shared からホストがわかるようになったら消す */
  isHost: boolean;
}

// リロードしても消えないように保存する。
// localStorage ではなく sessionStorage にするのは、同じブラウザの別タブで別のプレイヤーとして参加できるようにするため
const SESSION_KEY = 'engineer-wolf:session';

function loadSession(): Session | null {
  const saved = sessionStorage.getItem(SESSION_KEY);
  if (saved === null) return null;
  try {
    return JSON.parse(saved) as Session;
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

function saveSession(session: Session | null) {
  if (session === null) sessionStorage.removeItem(SESSION_KEY);
  else sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function App() {
  const [session, setSession] = useState<Session | null>(loadSession);

  function changeSession(next: Session | null) {
    saveSession(next);
    setSession(next);
  }

  if (session === null) return <Entrance onEnter={changeSession} />;
  return <Lobby session={session} onLeave={() => changeSession(null)} />;
}

function Entrance({ onEnter }: { onEnter: (session: Session) => void }) {
  const [name, setName] = useState('');
  const [gameId, setGameId] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function createGame(e: FormEvent) {
    e.preventDefault();
    const res = await api.games.$post({ json: { name } });
    if (!res.ok) {
      setError((await res.json()).error);
      return;
    }
    onEnter({ ...(await res.json()), isHost: true });
  }

  async function joinGame(e: FormEvent) {
    e.preventDefault();
    const res = await api.games[':gameId'].players.$post({ param: { gameId }, json: { name } });
    if (!res.ok) {
      setError((await res.json()).error);
      return;
    }
    onEnter({ ...(await res.json()), isHost: false });
  }

  return (
    <>
      <label>
        名前
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <form onSubmit={createGame}>
        <button type="submit">ゲームを作る</button>
      </form>
      <form onSubmit={joinGame}>
        <label>
          ゲームID
          <input
            value={gameId}
            onChange={(e) => setGameId(e.target.value.toUpperCase())}
            autoCapitalize="characters"
            autoComplete="off"
          />
        </label>
        <button type="submit">参加する</button>
      </form>
      {error && <p role="alert">{error}</p>}
    </>
  );
}

function Lobby({ session, onLeave }: { session: Session; onLeave: () => void }) {
  const [started, setStarted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startGame() {
    const res = await api.games[':gameId'].start.$post({
      param: { gameId: session.gameId },
      header: { 'x-player-id': session.playerId, 'x-player-token': session.token },
    });
    if (!res.ok) {
      setError((await res.json()).error);
      return;
    }
    setError(null);
    setStarted(true);
  }

  return (
    <>
      <p>ゲームID: {session.gameId}</p>
      <p>あなたのID: {session.playerId}</p>
      {/* 開始したことや自分の役職は、段階3の GET /shared と GET /private で表示する */}
      {started ? (
        <p>ゲームを始めました</p>
      ) : (
        session.isHost && (
          <button type="button" onClick={startGame}>
            ゲームを始める
          </button>
        )
      )}
      {error && <p role="alert">{error}</p>}
      <button type="button" onClick={onLeave}>
        最初の画面に戻る
      </button>
    </>
  );
}
