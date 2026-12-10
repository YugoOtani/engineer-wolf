// 状態はメモリで扱い、変更時にそのゲームの退避ファイルを原子的に置き換える。
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { Game } from '../game/game.ts';
import { GameStore } from './store.ts';

type Snapshot = ReturnType<Game['snapshot']>;
interface SavedGame { version: 1; game: Snapshot }

export class FileGameStore extends GameStore {
  readonly #directory: string;

  constructor(directory: string) {
    super();
    this.#directory = directory;
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    for (const name of readdirSync(directory)) {
      if (!name.endsWith('.json')) continue;
      const saved = readSavedGame(join(directory, name), name);
      super.save(Game.restore(saved.game));
    }
  }

  override get(gameId: string): Game | undefined {
    const game = super.get(gameId);
    // 書き込み失敗時には変更前の状態が残るよう、操作にはコピーを渡す。
    return game && Game.restore(game.snapshot());
  }

  override save(game: Game): void {
    const path = this.#path(game.id);
    const saved: SavedGame = { version: 1, game: game.snapshot() };
    writeFileSync(path + '.tmp', JSON.stringify(saved), { mode: 0o600, flush: true });
    renameSync(path + '.tmp', path);
    super.save(game);
  }

  override delete(gameId: string): void {
    rmSync(this.#path(gameId), { force: true });
    super.delete(gameId);
  }

  #path(gameId: string): string {
    if (!/^[A-Z2-9]{6}$/.test(gameId)) throw new Error('保存用のゲームIDが不正です');
    return join(this.#directory, gameId + '.json');
  }
}

function readSavedGame(path: string, name: string): SavedGame {
  const saved = JSON.parse(readFileSync(path, 'utf8')) as SavedGame;
  const state = saved?.game;
  if (saved?.version !== 1 || !/^[A-Z2-9]{6}\.json$/.test(name)
    || state?.id + '.json' !== name || !Array.isArray(state?.players) || state.players.length === 0
    || !Array.isArray(state.commits) || !Array.isArray(state.chat) || typeof state.turn !== 'number') {
    throw new Error(`ゲームの保存ファイルを読み込めません：${name}`);
  }
  return saved;
}
