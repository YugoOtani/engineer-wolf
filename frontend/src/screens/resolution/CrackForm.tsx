import { useState } from 'react';
import type { GameCommand, PrivateView, SharedView } from '../../api.ts';
import { commitHash } from '../../commitText.ts';
import { ErrorMessage } from '../../components/ErrorMessage.tsx';
import { AREA_LABELS, isImplementation } from '../../labels.ts';
import type { Session } from '../../session.ts';
import { useGameCommand } from '../game/useGameCommand.ts';

type Operation = Extract<GameCommand, { kind: 'CRACK' }>['operation'];
const OPERATIONS: Record<Operation['kind'], string> = {
  VIEW_HAND: '手札閲覧', CHANGE_CARD: 'カード変更', CHANGE_AREA: '作業領域変更',
  CHANGE_COMMIT: 'レビュー先変更', INJECT: 'バグ混入', INTERRUPT: '作業中断',
};

interface Props {
  shared: SharedView;
  me: PrivateView;
  session: Session;
  onChanged: () => void;
}

export function CrackForm({ shared, me, session, onChanged }: Props) {
  const [kind, setKind] = useState<Operation['kind']>(me.crack?.kind ?? 'VIEW_HAND');
  const [area, setArea] = useState<SharedView['areas'][number]['area']>(
    me.crack?.kind === 'CHANGE_AREA' ? me.crack.area : 'FRONTEND',
  );
  const [slot, setSlot] = useState(me.crack?.kind === 'CHANGE_CARD' ? me.crack.slot : 0);
  const [commitId, setCommitId] = useState(me.crack?.kind === 'CHANGE_COMMIT' ? me.crack.commitId : 0);
  const { send, pending, error } = useGameCommand(session, shared.turn, onChanged);
  const target = shared.players.find((p) => p.id === me.managementTarget);
  const reviewable = shared.commits.filter((commit) => isImplementation(commit.card) && commit.result?.kind !== 'NOT_MERGED');
  const operation = selectedOperation(kind, { slot, area, commitId });
  if (!target) return null;

  return (
    <form className="phase-form" onSubmit={(event) => { event.preventDefault(); void send({ kind: 'CRACK', operation }); }}>
      <p>対象：{target.name}{me.crack && ` ／ 選択済み：${OPERATIONS[me.crack.kind]}`}</p>
      <label>操作
        <select value={kind} onChange={(event) => setKind(event.target.value as Operation['kind'])}>
          {Object.entries(OPERATIONS).map(([key, label]) => <option key={key} value={key}
            disabled={key === 'CHANGE_COMMIT' && reviewable.length === 0}>{label}</option>)}
        </select>
      </label>
      {kind === 'CHANGE_AREA' && <label>変更後の開発領域
        <select value={area} onChange={(event) => setArea(event.target.value as typeof area)}>
          {shared.areas.map((item) => <option key={item.area} value={item.area}>{AREA_LABELS[item.area]}</option>)}
        </select>
      </label>}
      {kind === 'CHANGE_CARD' && <label>変更後の手札の位置
        <select value={slot} onChange={(event) => setSlot(Number(event.target.value))}>
          {[0, 1, 2].map((index) => <option key={index} value={index}>{index + 1}枚目</option>)}
        </select>
      </label>}
      {kind === 'CHANGE_COMMIT' && <label>変更後のコミット
        <select value={commitId} onChange={(event) => setCommitId(Number(event.target.value))}>
          <option value={0}>コミットを選択してください</option>
          {reviewable.map((commit) => <option key={commit.id} value={commit.id}>{commitHash(commit.id)}</option>)}
        </select>
      </label>}
      <button className="button-secondary" disabled={pending || (kind === 'CHANGE_COMMIT' && !commitId)}>操作を保存する</button>
      <ErrorMessage message={error} />
    </form>
  );
}

function selectedOperation(
  kind: Operation['kind'], { area, slot, commitId }: { area: SharedView['areas'][number]['area']; slot: number; commitId: number },
): Operation {
  if (kind === 'CHANGE_CARD') return { kind, slot };
  if (kind === 'CHANGE_AREA') return { kind, area };
  if (kind === 'CHANGE_COMMIT') return { kind, commitId };
  return { kind };
}
