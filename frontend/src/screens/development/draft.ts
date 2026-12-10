// 開発フェーズで、提出する前に選んでいる途中の行動（下書き）。出し先の見込みを出すため、画面全体で共有する

import type { PrivateView, SharedView } from '../../api.ts';

export interface Draft {
  card: PrivateView['hand'][number] | null;
  area: SharedView['areas'][number]['area'] | null;
  commitId: number | null;
  /** 意図的にバグを入れるか（産業スパイだけが答える）。まだ答えていなければ null */
  injectBug: boolean | null;
}

export const EMPTY_DRAFT: Draft = { card: null, area: null, commitId: null, injectBug: null };
