// そのスプリントのコミット（§10 全員に公開）と、領域ごとに進んだ分。
// 右上の S1〜S4 で、どのスプリントを見るかを切り替える

import type { SharedView } from '../../api.ts';
import { Panel } from '../../components/Panel.tsx';
import { CommitGraph } from '../game/CommitGraph.tsx';
import { DiffStat } from './DiffStat.tsx';
import { SprintTabs } from './SprintTabs.tsx';

interface Props {
  shared: SharedView;
  myId: string;
  sprint: number;
  onSelectSprint: (sprint: number) => void;
}

export function SprintLog({ shared, myId, sprint, onSelectSprint }: Props) {
  return (
    <Panel
      title="コミット履歴"
      aside={<SprintTabs count={shared.sprint} current={sprint} onSelect={onSelectSprint} />}
    >
      <DiffStat areas={shared.areas} progress={shared.progress} sprint={sprint} />
      <CommitGraph
        commits={shared.commits.filter((c) => c.sprint === sprint).reverse()}
        areas={shared.areas}
        players={shared.players}
        myId={myId}
      />
    </Panel>
  );
}
