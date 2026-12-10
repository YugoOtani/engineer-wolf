// ホストだけが開ける設定。スプリント数、領域ごとの必要工数、役職ごとの人数を決める。
// 必要工数と役職の人数は「自動」にすると参加人数から決まる。役職の人数を決めたときは、残りを通常のエンジニアで埋める

import { useState } from 'react';

import { api, authHeaders, type SharedView } from '../../api.ts';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { NumberStepper } from '../../components/NumberStepper.tsx';
import { AREA_LABELS, ROLE_LABELS } from '../../labels.ts';
import type { Session } from '../../session.ts';
import { CUSTOM_ROLES, customRoleTotal, draftFrom, settingsBody, type SettingsDraft } from './settingsDraft.ts';

interface Props {
  session: Session;
  settings: SharedView['settings'];
  playerCount: number;
  onSaved: () => void;
}

export function SettingsForm({ session, settings, playerCount, onSaved }: Props) {
  const [draft, setDraft] = useState(() => draftFrom(settings));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const engineers = playerCount - customRoleTotal(draft);

  function change(next: Partial<SettingsDraft>) {
    setDraft({ ...draft, ...next });
  }

  async function save() {
    setPending(true);
    const res = await api.games[':gameId'].settings.$put({
      param: { gameId: session.gameId }, header: authHeaders(session), json: settingsBody(draft),
    });
    setPending(false);
    if (!res.ok) {
      setError((await res.json()).error);
      return;
    }
    setError(null);
    onSaved();
  }

  return (
    <form className="settings-form" onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <NumberStepper label="スプリント数" value={draft.sprintCount} min={1} max={20}
        onChange={(sprintCount) => change({ sprintCount })} />

      <fieldset className="settings-group">
        <legend>必要工数</legend>
        <AutoSwitch custom={draft.customRequired} onChange={(customRequired) => change({ customRequired })} />
        {draft.customRequired && (Object.keys(draft.required) as (keyof SettingsDraft['required'])[]).map((area) => (
          <NumberStepper key={area} label={AREA_LABELS[area]} value={draft.required[area]} min={1} max={200}
            onChange={(value) => change({ required: { ...draft.required, [area]: value } })} />
        ))}
      </fieldset>

      <fieldset className="settings-group">
        <legend>役職の人数</legend>
        <AutoSwitch custom={draft.customRoles} onChange={(customRoles) => change({ customRoles })} />
        {draft.customRoles && <>
          {CUSTOM_ROLES.map((role) => (
            <NumberStepper key={role} label={ROLE_LABELS[role]} value={draft.roles[role]} min={0} max={20}
              onChange={(value) => change({ roles: { ...draft.roles, [role]: value } })} />
          ))}
          <p className={engineers < 0 ? 'error' : 'settings-rest'}>
            {engineers < 0 ? `参加人数（${playerCount}人）より${-engineers}人多い` : `${ROLE_LABELS.ENGINEER}：残りの${engineers}人`}
          </p>
        </>}
      </fieldset>

      <button className="button-secondary" disabled={pending}>設定を保存</button>
      <ErrorMessage message={error} />
    </form>
  );
}

function AutoSwitch({ custom, onChange }: { custom: boolean; onChange: (custom: boolean) => void }) {
  return (
    <div className="segmented">
      <button type="button" aria-pressed={!custom} onClick={() => onChange(false)}>人数から自動</button>
      <button type="button" aria-pressed={custom} onClick={() => onChange(true)}>指定する</button>
    </div>
  );
}
