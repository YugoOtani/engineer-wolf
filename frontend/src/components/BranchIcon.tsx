// git のブランチの形のアイコン。色は親の文字色を使う。ゲームのことは知らない

export function BranchIcon() {
  return (
    <svg
      className="branch-icon"
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="6" cy="5" r="2.5" />
      <circle cx="6" cy="19" r="2.5" />
      <circle cx="18" cy="7" r="2.5" />
      <path d="M6 7.5v9M18 9.5c0 5-12 3-12 7" />
    </svg>
  );
}
