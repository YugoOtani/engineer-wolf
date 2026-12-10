// このゲームの設定（スプリント数、必要工数）と役職の構成。全員に見せる

import type { SharedView } from '../../api.ts';
import { Panel } from '../../components/Panel.tsx';
import { AREA_LABELS, ROLE_SLOT_LABELS, ROLE_SLOT_TEAMS } from '../../labels.ts';

export function GameSettingsSummary({ settings }: { settings: SharedView['settings'] }) {
  return (
    <Panel title="ルール" aside={settings.customRoles || settings.customRequired ? 'ホストが設定' : '人数から自動'}>
      <dl className="settings-summary">
        <dt>スプリント数</dt>
        <dd>{settings.sprintCount}</dd>
        <dt>必要工数</dt>
        <dd>{settings.required.map((r) => `${AREA_LABELS[r.area]} ${r.required}`).join('・')}</dd>
        <dt>役職</dt>
        <dd>
          <ul className="role-chips">
            {settings.roles.map(({ role, count }) => (
              <li key={role} className={`team-${ROLE_SLOT_TEAMS[role]}`}>{ROLE_SLOT_LABELS[role]} {count}</li>
            ))}
          </ul>
        </dd>
      </dl>
    </Panel>
  );
}
