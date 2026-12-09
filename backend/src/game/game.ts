// ゲームの本体。HTTP のことは知らない。
// レスポンスに出すときは、この中身をそのまま返さず view.ts（段階3で作る）を通す。token が漏れないようにするため。

/** ゲームの進行段階。今はロビーだけ。 */
export type Phase = 'LOBBY';

export interface Player {
  id: string;
  name: string;
  /** 本人だと確かめるための秘密の値。本人以外に見せない */
  token: string;
}

export class Game {
  readonly id: string;
  readonly hostId: string;
  readonly players: Player[];
  phase: Phase = 'LOBBY';

  /** 作った人（host）がホストになり、最初のプレイヤーになる（§8-1） */
  constructor(id: string, host: Player) {
    this.id = id;
    this.hostId = host.id;
    this.players = [host];
  }
}
