// スプリントの流れ（§9 Phase 1〜7）と、いまどこにいるか。
// PM選出・プランニング・管理・CI/CD・スプリント終了はまだ画面がない（サーバーがすぐに進める）が、流れが分かるように並べておく

import type { SharedView } from '../../api.ts';

const PHASE_LABELS = ['PM選出', '計画', '管理', '開発', 'CI/CD', '振返り', '終了'] as const;

/** いまのフェーズが PHASE_LABELS の何番目か。終わったあとはすべて済んだことにする */
const CURRENT_INDEX = {
  LOBBY: -1,
  DEVELOPMENT: 3,
  RETRO: 5,
  FINISHED: PHASE_LABELS.length,
} as const satisfies Record<SharedView['phase'], number>;

export function PhaseNav({ phase }: { phase: SharedView['phase'] }) {
  const current = CURRENT_INDEX[phase];
  return (
    <nav className="phase-nav" aria-label="フェーズ">
      {PHASE_LABELS.map((label, i) => (
        <span
          key={label}
          className={i === current ? 'is-current' : i < current ? 'is-past' : undefined}
          aria-current={i === current ? 'step' : undefined}
        >
          {label}
        </span>
      ))}
    </nav>
  );
}
