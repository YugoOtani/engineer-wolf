// マージ権限の変更の履歴（§6.1）。いま権限のない人は PhaseStatus に出すので、ここでは履歴だけを出す

import type { SharedView } from '../../api.ts';

export function MergeStatus({ shared }: { shared: SharedView }) {
  const names = new Map(shared.players.map((p) => [p.id, p.name]));
  if (shared.mergeHistory.length === 0) return null;
  return (
    <details className="sprint-details">
      <summary>マージ権限の変更</summary>
      <ul>
        {[...shared.mergeHistory].reverse().map((entry) => (
          <li key={entry.sprint}>S{entry.sprint}　{names.get(entry.pmId)}が{names.get(entry.target)}の権限を
            {entry.change === 'REVOKE' ? '剥奪' : '復元'}</li>
        ))}
      </ul>
    </details>
  );
}
