// ルールを変える画面（ホストだけがロビーから開く）。変えた値はすぐに保存されるので、右上の × で閉じるだけでよい

import type { SharedView } from '../../api.ts';
import { SheetHeader } from '../../components/SheetHeader.tsx';
import type { Session } from '../../session.ts';
import { SettingsForm } from './SettingsForm.tsx';

interface Props {
  session: Session;
  shared: SharedView;
  /** ルールを保存したあとに呼ぶ（取り直すため） */
  onChanged: () => void;
  /** 閉じてロビーに戻る */
  onClose: () => void;
}

export function RulesScreen({ session, shared, onChanged, onClose }: Props) {
  return (
    <div className="screen">
      <SheetHeader title="ルール" onClose={onClose} />
      <SettingsForm session={session} settings={shared.settings} playerCount={shared.players.length} onSaved={onChanged} />
    </div>
  );
}
