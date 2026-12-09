// リリース判定で勝った陣営（§12）

import type { SharedView } from '../../api.ts';
import { TEAM_LABELS } from '../../labels.ts';

export function Winner({ result }: { result: NonNullable<SharedView['result']> }) {
  return (
    <p>
      リリース判定: {result.winner === 'COMPANY' ? 'リリース成功' : 'リリース失敗'}（{TEAM_LABELS[result.winner]}の勝ち）
    </p>
  );
}
