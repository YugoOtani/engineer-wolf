// フェーズの残り時間。0秒を過ぎても 0秒のまま出す（時間を過ぎても操作はできる）

import { useEffect, useState } from 'react';

export function PhaseTimer({ guideTime }: { guideTime: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [guideTime]);

  const seconds = Math.max(0, Math.ceil((guideTime - now) / 1000));
  return <span>残り {seconds}秒</span>;
}
