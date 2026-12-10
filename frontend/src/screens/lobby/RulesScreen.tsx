// ルールを変える画面（ホストだけがロビーから開く）。変えた値はすぐに保存されるので、左上の ‹ でロビーに戻るだけでよい

import type { SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';
import { SettingsForm } from './SettingsForm.tsx';

interface Props {
  session: Session;
  shared: SharedView;
  /** ルールを保存したあとに呼ぶ（取り直すため） */
  onChanged: () => void;
  /** ロビーに戻る */
  onBack: () => void;
}

export function RulesScreen({ session, shared, onChanged, onBack }: Props) {
  return (
    <div className="screen">
      <header className="rules-header">
        <button type="button" className="back-button" aria-label="ロビーに戻る" onClick={onBack}>‹</button>
        <h1 className="game-title">ルール</h1>
      </header>
      <SettingsForm session={session} settings={shared.settings} playerCount={shared.players.length} onSaved={onChanged} />
    </div>
  );
}
