import type { SharedView } from '../../api.ts';

export function MergeStatus({ shared }: { shared: SharedView }) {
  const names = new Map(shared.players.map((p) => [p.id, p.name]));
  const restricted = shared.players.filter((p) => !p.canMerge);
  if (shared.mergeHistory.length === 0 && restricted.length === 0) return null;
  return (
    <details className="sprint-details">
      <summary>マージ権限{restricted.length > 0 && `（権限なし ${restricted.length}人）`}</summary>
      {restricted.length > 0 && <p>権限なし：{restricted.map((p) => p.name).join('、')}</p>}
      <ul>
        {[...shared.mergeHistory].reverse().map((entry) => (
          <li key={entry.sprint}>S{entry.sprint}　{names.get(entry.pmId)}が{names.get(entry.target)}の権限を
            {entry.change === 'REVOKE' ? '剥奪' : '復元'}</li>
        ))}
      </ul>
    </details>
  );
}
