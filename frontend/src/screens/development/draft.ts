// 開発フェーズで、提出する前に選んでいる途中の行動（下書き）。出し先の見込みを出すため、画面全体で共有する

import type { PrivateView, SharedView } from '../../api.ts';

export interface Draft {
  card: PrivateView['hand'][number] | null;
  /** 選んだカードの手札での位置。同じ種類のカードが複数あるときに、どれを選んだかを見せるため */
  slot: number | null;
  area: SharedView['areas'][number]['area'] | null;
  commitId: number | null;
  /** 意図的にバグを入れるか（産業スパイだけが答える）。まだ答えていなければ null */
  injectBug: boolean | null;
  /** カードを出さずにこのスプリントをパスするか */
  pass: boolean;
}

export const EMPTY_DRAFT: Draft = { card: null, slot: null, area: null, commitId: null, injectBug: null, pass: false };
