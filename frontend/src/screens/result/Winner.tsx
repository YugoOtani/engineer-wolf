// リリース判定の結果と、勝った陣営（§12）

import type { SharedView } from '../../api.ts';
import { TEAM_LABELS } from '../../labels.ts';

export function Winner({ result }: { result: NonNullable<SharedView['result']> }) {
  return (
    <section className={`verdict verdict-${result.winner}`}>
      <h2 className="verdict-title">{result.winner === 'COMPANY' ? 'リリース成功' : 'リリース失敗'}</h2>
      <span className="verdict-team">{TEAM_LABELS[result.winner]}の勝利</span>
    </section>
  );
}
