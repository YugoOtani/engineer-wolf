// 開発フェーズ（§9 Phase 4）。いまは自分の役職と本人宛ての通知を出すだけ。
// カードの提出などは段階5で足す

import type { PrivateView, SharedView } from '../../api.ts';
import { MyRole } from './MyRole.tsx';
import { Notices } from './Notices.tsx';

export function Development({ shared, me }: { shared: SharedView; me: PrivateView }) {
  return (
    <>
      <p>ゲームID: {shared.gameId}</p>
      <p>開発フェーズ</p>
      <MyRole role={me.role} />
      <Notices notices={me.notices} />
    </>
  );
}
