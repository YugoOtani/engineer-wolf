import type { SharedView } from '../../api.ts';
import { commitHash, commitMessage } from '../../commitText.ts';
import { OptionList } from '../../components/OptionList.tsx';

interface Props {
  commits: SharedView['commits'];
  selected: number | null;
  onSelect: (id: number) => void;
}

export function CommitQuestion({ commits, selected, onSelect }: Props) {
  if (commits.length === 0) return <p>まだ調査できる実装コミットがありません。</p>;
  return <OptionList options={commits.map((commit) => ({
    key: String(commit.id), label: `${commitHash(commit.id)} ${commitMessage(commit)}`, selected: selected === commit.id,
  }))} onSelect={(key) => onSelect(Number(key))} />;
}
