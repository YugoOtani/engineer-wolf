// 作る・参加するのフォームの上に出す見出し。左の ‹ でタイトル画面に戻る

interface Props {
  title: string;
  onBack: () => void;
}

export function EntranceHeader({ title, onBack }: Props) {
  return (
    <header className="entrance-header">
      <button type="button" className="back-button" aria-label="タイトルに戻る" onClick={onBack}>
        ‹
      </button>
      <h1 className="game-title">{title}</h1>
    </header>
  );
}
