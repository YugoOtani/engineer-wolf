// いまのフェーズ。左に「○○フェーズ」と残り時間、その下に薄い字でフェーズの説明を出す。
// 右にマージ権限のない人とPMの名前を出す（どちらも全員に公開している情報）

import type { SharedView } from '../../api.ts';
import { PhaseTimer } from './PhaseTimer.tsx';

const PHASE_DESCRIPTIONS = {
  LOBBY: '',
  ELECTION: '全員の投票で、このスプリントのPMを決めます',
  PLANNING: '状況を確かめて、作業の分担を話し合います',
  MANAGEMENT: 'PMと特殊役職が能力を使います',
  DEVELOPMENT: '手札から1枚選び、作業する場所を決めます',
  RESOLUTION: 'クラッキングとCI/CDの準備を確定します',
  RETRO: '開発の結果を確かめて、話し合います',
  FINISHED: 'リリース判定の結果です',
} as const satisfies Record<SharedView['phase'], string>;

export function PhaseStatus({ shared, phaseLabel }: { shared: SharedView; phaseLabel: string }) {
  const pm = shared.players.find((player) => player.id === shared.pmId);
  const restricted = shared.players.filter((player) => !player.canMerge);
  return (
    <div className="phase-status">
      <div className="phase-status-main">
        <p className="phase-status-title">
          <b>{phaseLabel}フェーズ</b>
          {shared.deadline !== null && <PhaseTimer guideTime={shared.deadline} />}
        </p>
        <p className="phase-status-note">{PHASE_DESCRIPTIONS[shared.phase]}</p>
      </div>
      <div className="phase-status-people">
        {restricted.length > 0 && <p>権限なし：{restricted.map((player) => player.name).join('、')}</p>}
        {pm && <p>PM：{pm.name}</p>}
      </div>
    </div>
  );
}
