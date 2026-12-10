// ホストが設定を変えたらすぐに保存する。続けて変えたときは、送っている保存が終わってから最後の値だけを送る
// （保存の順番が入れ替わって、古い値が残らないように）

import { useRef, useState } from 'react';

import { api, authHeaders } from '../../api.ts';
import type { Session } from '../../session.ts';
import { settingsBody, type SettingsDraft } from './settingsDraft.ts';

export function useSaveSettings(session: Session, onSaved: () => void) {
  const [error, setError] = useState<string | null>(null);
  const waiting = useRef<SettingsDraft | null>(null);
  const sending = useRef(false);

  async function sendWaiting() {
    while (waiting.current !== null) {
      const draft = waiting.current;
      waiting.current = null;
      setError(await putSettings(session, draft));
    }
  }

  async function save(draft: SettingsDraft) {
    waiting.current = draft;
    if (sending.current) return;
    sending.current = true;
    try {
      await sendWaiting();
    } finally {
      sending.current = false;
    }
    onSaved();
  }

  return { save, error };
}

/** 保存する。失敗したときはエラーの文言を返す */
async function putSettings(session: Session, draft: SettingsDraft): Promise<string | null> {
  const res = await api.games[':gameId'].settings.$put({
    param: { gameId: session.gameId }, header: authHeaders(session), json: settingsBody(draft),
  });
  return res.ok ? null : (await res.json()).error;
}
