// グループごとに、いまつながっているメンバーを数える（ゲームごとに、SSE でつながっているプレイヤーを数えるのに使う）。
// 同じメンバーが同時に何本つながってもよい（タブを2つ開いた、つなぎ直しで新しい接続が古い接続より先に届いた）。
// 1本でもつながっていれば「つながっている」とみなし、0本になったら「つながっていない」とみなす。
// 実行環境に依存するものは使わない。

export class Presence {
  /** グループ → メンバー → つながっている本数（0本になったメンバーは消す） */
  readonly #counts = new Map<string, Map<string, number>>();
  /** 定期取得しているメンバーは、締切まで接続1本として扱う。 */
  readonly #polls = new Map<string, Map<string, number>>();

  refreshPoll(group: string, member: string, deadline: number): boolean {
    let members = this.#polls.get(group);
    if (!members) {
      members = new Map();
      this.#polls.set(group, members);
    }
    const firstPoll = !members.has(member);
    members.set(member, deadline);
    return firstPoll && this.connect(group, member);
  }

  expirePolls(now: number): Set<string> {
    const changed = new Set<string>();
    for (const [group, members] of this.#polls) {
      for (const [member, deadline] of members) {
        if (deadline <= now && this.removePoll(group, member)) changed.add(group);
      }
    }
    return changed;
  }

  removePoll(group: string, member: string): boolean {
    const members = this.#polls.get(group);
    if (!members?.delete(member)) return false;
    if (members.size === 0) this.#polls.delete(group);
    return this.disconnect(group, member);
  }

  /** つながったことを記録する。つながっていなかったメンバーが、これでつながったなら true */
  connect(group: string, member: string): boolean {
    let members = this.#counts.get(group);
    if (members === undefined) {
      members = new Map();
      this.#counts.set(group, members);
    }
    const count = members.get(member) ?? 0;
    members.set(member, count + 1);
    return count === 0;
  }

  /** 切れたことを記録する。connect と同じ回数だけ呼ぶ。これでつながっていない状態になったなら true */
  disconnect(group: string, member: string): boolean {
    const members = this.#counts.get(group);
    const count = members?.get(member);
    if (members === undefined || count === undefined) return false;
    if (count > 1) {
      members.set(member, count - 1);
      return false;
    }
    members.delete(member);
    if (members.size === 0) this.#counts.delete(group);
    return true;
  }

  /** そのグループで、いまつながっているメンバー */
  members(group: string): ReadonlySet<string> {
    return new Set(this.#counts.get(group)?.keys());
  }
}
