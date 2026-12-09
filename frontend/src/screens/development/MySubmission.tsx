// このスプリントに自分が出したカードと作業対象。本人にだけ見える

import type { PrivateView } from '../../api.ts';
import { AREA_LABELS, CARD_LABELS } from '../../labels.ts';

export function MySubmission({ submission }: { submission: NonNullable<PrivateView['submission']> }) {
  return (
    <p>
      出したカード: {CARD_LABELS[submission.card]}（{AREA_LABELS[submission.area]}）
      {submission.injectBug && '・バグを入れる'}
      <br />
      全員がそろうのを待っています
    </p>
  );
}
