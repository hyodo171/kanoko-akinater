// =============================================
// ユーザー（users テーブル）の読み書き
// =============================================

import "server-only";
import { z } from "zod";
import { getDatabase } from "./database";

// 画面やプログラムで使うユーザーの形（パスワードのハッシュは含めない）
export type User = {
  id: number;
  username: string;
};

// ログインの確認に使う形（パスワードのハッシュも含む）
// 「User & { ... }」は「User の項目に、{ ... } の項目を足した形」という意味
export type UserWithPasswordHash = User & {
  passwordHash: string;
};

// データベースから読んだ1行の検査表
const UserRowSchema = z.object({
  id: z.number(),
  username: z.string(),
});

const UserWithPasswordRowSchema = z.object({
  id: z.number(),
  username: z.string(),
  password_hash: z.string(),
});

// ユーザー名でユーザーを探す（見つからなければ undefined）
export function findUserByUsername(username: string): UserWithPasswordHash | undefined {
  // 「?」の所に、後ろで渡した値が入る（プレースホルダー）。
  // 文字をつなげて SQL を作ると、入力に SQL を混ぜ込まれる危険がある（SQL インジェクション）ので、必ずこの書き方にする。
  const row = getDatabase()
    .prepare("SELECT id, username, password_hash FROM users WHERE username = ?")
    .get(username);
  if (row === undefined) {
    return undefined;
  }

  const checked = UserWithPasswordRowSchema.parse(row);
  return { id: checked.id, username: checked.username, passwordHash: checked.password_hash };
}

// id でユーザーを探す（見つからなければ undefined）
export function findUserById(userId: number): User | undefined {
  const row = getDatabase().prepare("SELECT id, username FROM users WHERE id = ?").get(userId);
  if (row === undefined) {
    return undefined;
  }
  return UserRowSchema.parse(row);
}

// ユーザーを作って、新しい id を返す
export function createUser(username: string, passwordHash: string): number {
  const result = getDatabase()
    .prepare("INSERT INTO users (username, password_hash) VALUES (?, ?)")
    .run(username, passwordHash);
  // lastInsertRowid は「今追加した行の id」。number か bigint で返ってくるので number にそろえる
  return Number(result.lastInsertRowid);
}
