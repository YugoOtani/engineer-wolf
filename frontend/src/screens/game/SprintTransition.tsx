// スプリントが変わったとき（§9 Phase 7 → Phase 1）の演出。「Sprint N」が「Sprint N+1」に切り替わるスライドを見せてから、
// 手札の補充で引いたカードを画面いっぱいに出す。右上の × で閉じると、そのスプリントの最初のフェーズの画面が見える。
// 見終えたスプリントは、リロードしても見せ直さない。
// フェーズが変わっても演出をやり直さないように、フェーズごとの画面の外に置く

import { useState } from 'react';

import type { PrivateView, SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';
import { useStoredValue } from '../../useStoredValue.ts';
import { DrawnCardsSheet } from './DrawnCardsSheet.tsx';
import { SprintSlide } from './SprintSlide.tsx';

interface Props {
  shared: SharedView;
  me: PrivateView;
  session: Session;
}

export function SprintTransition({ shared, me, session }: Props) {
  // 演出を見終えたスプリント。第1スプリントは始まったときに役職を見せるので、演出は第2スプリントから
  const [seen, setSeen] = useStoredValue(`engineer-wolf:sprint-seen:${shared.gameId}:${session.playerId}`, 1);
  // スライドを見終えて、引いたカードを出しているスプリント
  const [slid, setSlid] = useState(0);
  const sprint = shared.sprint;
  if (sprint <= seen) return null;

  if (slid !== sprint) {
    return <SprintSlide from={sprint - 1} to={sprint} sprintCount={shared.sprintCount} onDone={() => setSlid(sprint)} />;
  }
  return <DrawnCardsSheet sprint={sprint} drawn={me.drawn} onClose={() => setSeen(sprint)} />;
}
