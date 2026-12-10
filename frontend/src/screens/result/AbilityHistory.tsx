import type { SharedView } from '../../api.ts';
import { Panel } from '../../components/Panel.tsx';

export function AbilityHistory({ shared }: { shared: SharedView }) {
  const entries = shared.result?.abilities ?? [];
  if (entries.length === 0) return null;
  const names = new Map(shared.players.map((player) => [player.id, player.name]));
  return (
    <Panel title="特殊能力の使用履歴">
      <ol className="panel-list ability-history">
        {entries.map((entry, index) => (
          <li key={index}>S{entry.sprint}　{names.get(entry.actorId)} → {names.get(entry.targetId)}　{entry.detail}</li>
        ))}
      </ol>
    </Panel>
  );
}
