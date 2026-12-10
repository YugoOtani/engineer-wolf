// 基本の画面から開いた画面の見出し。右上の × で閉じる。onBack を渡すと左に ‹ を出し、ひとつ前に戻れる。ゲームのことは知らない

interface Props {
  title?: string;
  onClose: () => void;
  onBack?: () => void;
  /** 開いたらすぐ閉じられるように、× にフォーカスを移す */
  focusClose?: boolean;
}

export function SheetHeader({ title, onClose, onBack, focusClose = false }: Props) {
  return (
    <header className="sheet-header">
      {onBack !== undefined && (
        <button type="button" className="sheet-header-button" aria-label="戻る" onClick={onBack}>‹</button>
      )}
      {title !== undefined && <h1 className="sheet-title">{title}</h1>}
      <button type="button" className="sheet-header-button sheet-close" aria-label="閉じる" onClick={onClose}
        autoFocus={focusClose}>×</button>
    </header>
  );
}
