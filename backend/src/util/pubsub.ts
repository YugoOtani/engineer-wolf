// キーごとに購読者を持ち、publish でそのキーの購読者を全員呼ぶ。
// 購読者には何も渡さない。「変わった」とだけ伝え、中身は受け取った側が取り直す（AGENTS.md「情報の公開範囲」）。
// 実行環境に依存するもの（Node.js の EventEmitter など）は使わない。

/** 購読をやめる */
export type Unsubscribe = () => void;

export class PubSub {
  readonly #listeners = new Map<string, Set<() => void>>();

  /** 購読するたびに新しい関数を渡す（同じ関数を2回渡すと、1つの購読として扱われる） */
  subscribe(key: string, listener: () => void): Unsubscribe {
    let listeners = this.#listeners.get(key);
    if (listeners === undefined) {
      listeners = new Set();
      this.#listeners.set(key, listeners);
    }
    listeners.add(listener);

    return () => {
      const current = this.#listeners.get(key);
      if (current === undefined) return;
      current.delete(listener);
      if (current.size === 0) this.#listeners.delete(key);
    };
  }

  publish(key: string): void {
    // 呼んでいるあいだに購読をやめる人がいても、全員に1回ずつ届くように、先に写しを取る
    for (const listener of [...(this.#listeners.get(key) ?? [])]) listener();
  }

  /** そのキーを購読している数（購読をやめた接続が残っていないかを確かめるため） */
  size(key: string): number {
    return this.#listeners.get(key)?.size ?? 0;
  }
}
