import type { PrivateView, SharedView } from '../../api.ts';
import type { Session } from '../../session.ts';

export interface SprintScreenProps {
  session: Session;
  shared: SharedView;
  me: PrivateView;
  onChanged: () => void;
  onLeave: () => void;
}
