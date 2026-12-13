// ブランチのログに挟むテストの結果。コミットとは別の区切り線（--- test: バグ2件 ---）にし、その位置までの実装・修正を調べた結果だと分かるようにする。
// 押すと、テストのコミットの詳細を開く

interface Props {
  /** その領域の残存バグ数 */
  bugs: number;
  /** テストした人の名前（自分なら「あなた」） */
  author: string | undefined;
  onSelect: () => void;
}

export function TestMarker({ bugs, author, onSelect }: Props) {
  return (
    <button type="button" className="test-marker" onClick={onSelect}>
      <span className="test-marker-rule" aria-hidden="true" />
      <span className="test-marker-text">
        test: <b className={bugs > 0 ? 'test-bugs' : 'test-clean'}>バグ{bugs}件</b>
        <span className="test-marker-author">{author}</span>
      </span>
      <span className="test-marker-rule" aria-hidden="true" />
    </button>
  );
}
