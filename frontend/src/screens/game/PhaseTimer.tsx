import { useEffect, useState } from 'react';

export function PhaseTimer({ guideTime }: { guideTime: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [guideTime]);

  const seconds = Math.ceil((guideTime - now) / 1000);
  return <span>{seconds > 0 ? `目安まで ${seconds}秒` : '目安時間を経過'}</span>;
}
