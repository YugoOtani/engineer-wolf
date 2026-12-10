// ホストが変えるルール。スプリント数、領域ごとの必要工数、役職ごとの人数を、数をスクロールして選ぶ。変えたらすぐに保存する。
// 必要工数と役職の人数は「人数から自動算出」で参加人数から決まるようにでき、そのあいだは自動で決まった値を出す。
// 自動のときに数を選ぶと、その値で指定したことになる。役職の人数を決めたときは、残りを通常のエンジニアで埋める

import { useState } from 'react';

import type { SharedView } from '../../api.ts';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { Panel } from '../../components/Panel.tsx';
import { ScrollPicker } from '../../components/ScrollPicker.tsx';
import { AREA_LABELS, ROLE_LABELS } from '../../labels.ts';
import type { Session } from '../../session.ts';
import { CUSTOM_ROLES, customRoleTotal, draftFrom, type SettingsDraft } from './settingsDraft.ts';
import { useSaveSettings } from './useSaveSettings.ts';

type Area = keyof SettingsDraft['required'];

interface Props {
  session: Session;
  settings: SharedView['settings'];
  playerCount: number;
  onSaved: () => void;
}

export function SettingsForm({ session, settings, playerCount, onSaved }: Props) {
  const [draft, setDraft] = useState(() => draftFrom(settings));
  const { save, error } = useSaveSettings(session, onSaved);
  const shown = shownDraft(draft, settings);
  const engineers = playerCount - customRoleTotal(shown);

  function change(next: Partial<SettingsDraft>) {
    const changed = { ...draft, ...next };
    setDraft(changed);
    void save(changed);
  }

  return (
    <Panel className="settings-form">
      <ScrollPicker label="スプリント数" value={shown.sprintCount} min={1} max={20}
        onChange={(sprintCount) => change({ sprintCount })} />

      <fieldset className="settings-group">
        <SettingsGroupHead title="必要工数" auto={!draft.customRequired}
          onAuto={() => change({ customRequired: false })} />
        {(Object.keys(shown.required) as Area[]).map((area) => (
          <ScrollPicker key={area} label={AREA_LABELS[area]} value={shown.required[area]} min={1} max={200}
            onChange={(value) => change({ customRequired: true, required: { ...shown.required, [area]: value } })} />
        ))}
      </fieldset>

      <fieldset className="settings-group">
        <SettingsGroupHead title="役職の人数" auto={!draft.customRoles}
          onAuto={() => change({ customRoles: false })} />
        {CUSTOM_ROLES.map((role) => (
          <ScrollPicker key={role} label={ROLE_LABELS[role]} value={shown.roles[role]} min={0} max={20}
            onChange={(value) => change({ customRoles: true, roles: { ...shown.roles, [role]: value } })} />
        ))}
        <p className={engineers < 0 ? 'error' : 'settings-rest'}>
          {engineers < 0 ? `参加人数（${playerCount}人）より${-engineers}人多い` : `${ROLE_LABELS.ENGINEER}：残りの${engineers}人`}
        </p>
        {!draft.customRoles && hasSpecialists(settings) && <p className="settings-rest">専門エンジニアの領域は開始時に抽選</p>}
      </fieldset>

      <ErrorMessage message={error} />
    </Panel>
  );
}

/** 見出しと「人数から自動算出」ボタン。自動のあいだはボタンを押した状態にする */
function SettingsGroupHead({ title, auto, onAuto }: { title: string; auto: boolean; onAuto: () => void }) {
  return (
    <legend className="settings-group-head">
      <span>{title}</span>
      <button type="button" className="settings-auto" aria-pressed={auto} disabled={auto} onClick={onAuto}>
        人数から自動算出
      </button>
    </legend>
  );
}

/** 画面に出す値。自動の項目は、参加人数から自動で決まった値（共有データの設定）を出す */
function shownDraft(draft: SettingsDraft, settings: SharedView['settings']): SettingsDraft {
  const auto = draftFrom(settings);
  return {
    ...draft,
    required: draft.customRequired ? draft.required : auto.required,
    roles: draft.customRoles ? draft.roles : auto.roles,
  };
}

function hasSpecialists(settings: SharedView['settings']): boolean {
  return settings.roles.some(({ role }) => role === 'SPECIALIST');
}
