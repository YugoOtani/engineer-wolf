// 「Sprint N」の数字が横に流れて「N+1」に切り替わる演出。画面いっぱいに出し、終わるか画面を押すと onDone を呼ぶ

import { useEffect } from 'react';

/** スライドが始まるまでの間（0.5秒）、動く時間（0.6秒）、新しい数字を見せておく時間を合わせた長さ */
const SLIDE_MS = 2000;

interface Props {
  from: number;
  to: number;
  sprintCount: number;
  onDone: () => void;
}

export function SprintSlide({ from, to, sprintCount, onDone }: Props) {
  useEffect(() => {
    // 出したときの1回だけ数える。取り直しで描き直されても、数え直さない
    const timer = setTimeout(onDone, SLIDE_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="sprint-slide" role="dialog" aria-modal="true" aria-label={`Sprint ${to} を開始`} onClick={onDone}>
      <p className="sprint-slide-label">Sprint</p>
      <div className="sprint-slide-window">
        <div className="sprint-slide-track">
          <span aria-hidden="true">{from}</span>
          <span>{to}</span>
        </div>
      </div>
      <p className="sprint-slide-count">/ {sprintCount}</p>
    </div>
  );
}
