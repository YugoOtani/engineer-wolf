// 基本の画面から開いた画面の見出し。右上の × で閉じる。onBack を渡すと左に ‹ を出し、ひとつ前に戻れる。ゲームのことは知らない

interface Props {
  title?: string;
  detail?: string;
  onClose: () => void;
  onBack?: () => void;
  /** 開いたらすぐ閉じられるように、× にフォーカスを移す */
  focusClose?: boolean;
}

export function SheetHeader({ title, detail, onClose, onBack, focusClose = false }: Props) {
  return (
    <header className="sheet-header">
      {onBack !== undefined && (
        <button type="button" className="sheet-header-button" aria-label="戻る" onClick={onBack}>
          <Icon path="M15 5l-7 7 7 7" />
        </button>
      )}
      {title !== undefined && <h1 className="sheet-title">{title}</h1>}
      {detail && <span className="sheet-header-detail">{detail}</span>}
      <button type="button" className="sheet-header-button sheet-close" aria-label="閉じる" onClick={onClose}
        autoFocus={focusClose}>
        <Icon path="M6 6l12 12M18 6L6 18" />
      </button>
    </header>
  );
}

function Icon({ path }: { path: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}
