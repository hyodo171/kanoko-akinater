// =============================================
// 投稿（posts テーブルと post_tags テーブル）の読み書き
// =============================================

import "server-only";
import { z } from "zod";
import { TagKeySchema } from "@/lib/tags";
import type { TagKey } from "@/lib/tags";
import { getDatabase, runInTransaction } from "./database";

// 一覧に出す投稿の最大の数（新しい順）
const MAX_LIST_COUNT = 100;

// 画面で使う投稿の形
export type Post = {
  id: number;
  userId: number;
  username: string; // 投稿した人の名前
  spotId: string | null; // 既存の観光地への口コミのとき、その観光地の id
  placeName: string | null; // 新しい場所の紹介のとき、その場所の名前
  placeArea: string | null; // 新しい場所の市区町村（書かれていなければ null）
  body: string; // 本文
  imageFile: string | null; // 画像のファイル名（画像がなければ null）
  createdAt: string; // 投稿した日時（UTC。例: "2026-12-16 05:30:00"）
  tags: TagKey[];
};

// 新しく保存する投稿の形
export type NewPost = {
  userId: number;
  spotId: string | null;
  placeName: string | null;
  placeArea: string | null;
  body: string;
  imageFile: string | null;
  tags: TagKey[];
};

// データベースから読んだ1行の検査表（nullable は「null でもよい」）
const PostRowSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  username: z.string(),
  spot_id: z.string().nullable(),
  place_name: z.string().nullable(),
  place_area: z.string().nullable(),
  body: z.string(),
  image_file: z.string().nullable(),
  created_at: z.string(),
});

const TagRowSchema = z.object({
  tag: z.string(),
});

const PostOwnerRowSchema = z.object({
  user_id: z.number(),
  image_file: z.string().nullable(),
});

// 投稿と、投稿した人の名前を一緒に読む SQL（JOIN は「2つの表をつなげて読む」という意味）
const SELECT_POSTS_SQL = `
  SELECT posts.id, posts.user_id, users.username, posts.spot_id, posts.place_name,
         posts.place_area, posts.body, posts.image_file, posts.created_at
  FROM posts
  JOIN users ON users.id = posts.user_id
`;

// 1つの投稿に付いているタグを読む（保存した順）
function readTags(postId: number): TagKey[] {
  const rows = getDatabase().prepare("SELECT tag FROM post_tags WHERE post_id = ? ORDER BY rowid").all(postId);

  const tags: TagKey[] = [];
  for (const row of rows) {
    // 12個のタグ以外の名前が入っていたら、表示しない
    const checked = TagKeySchema.safeParse(TagRowSchema.parse(row).tag);
    if (checked.success) {
      tags.push(checked.data);
    }
  }
  return tags;
}

// 投稿の一覧を、新しい順に返す。
// tag を指定したときは、そのタグが付いた投稿だけを返す（null なら全部）。
export function listPosts(tag: TagKey | null): Post[] {
  const database = getDatabase();

  let rows: unknown[];
  if (tag === null) {
    rows = database.prepare(`${SELECT_POSTS_SQL} ORDER BY posts.id DESC LIMIT ?`).all(MAX_LIST_COUNT);
  } else {
    rows = database
      .prepare(
        `${SELECT_POSTS_SQL}
         WHERE posts.id IN (SELECT post_id FROM post_tags WHERE tag = ?)
         ORDER BY posts.id DESC LIMIT ?`,
      )
      .all(tag, MAX_LIST_COUNT);
  }

  const posts: Post[] = [];
  for (const row of rows) {
    const checked = PostRowSchema.parse(row);
    posts.push({
      id: checked.id,
      userId: checked.user_id,
      username: checked.username,
      spotId: checked.spot_id,
      placeName: checked.place_name,
      placeArea: checked.place_area,
      body: checked.body,
      imageFile: checked.image_file,
      createdAt: checked.created_at,
      tags: readTags(checked.id),
    });
  }
  return posts;
}

// 投稿を保存して、新しい id を返す。
// 投稿とタグは、トランザクションでまとめて保存する（途中で失敗したら全部取り消す）。
export function createPost(post: NewPost): number {
  return runInTransaction(() => {
    const database = getDatabase();

    const result = database
      .prepare(
        `INSERT INTO posts (user_id, spot_id, place_name, place_area, body, image_file)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(post.userId, post.spotId, post.placeName, post.placeArea, post.body, post.imageFile);
    const postId = Number(result.lastInsertRowid);

    const insertTag = database.prepare("INSERT INTO post_tags (post_id, tag) VALUES (?, ?)");
    for (const tag of post.tags) {
      insertTag.run(postId, tag);
    }

    return postId;
  });
}

// 消してよいかを確かめるために、投稿した人と画像のファイル名を返す（投稿がなければ undefined）
export function findPostOwner(postId: number): { userId: number; imageFile: string | null } | undefined {
  const row = getDatabase().prepare("SELECT user_id, image_file FROM posts WHERE id = ?").get(postId);
  if (row === undefined) {
    return undefined;
  }
  const checked = PostOwnerRowSchema.parse(row);
  return { userId: checked.user_id, imageFile: checked.image_file };
}

// 投稿を消す（ON DELETE CASCADE なので、タグも一緒に消える）
export function deletePost(postId: number): void {
  getDatabase().prepare("DELETE FROM posts WHERE id = ?").run(postId);
}
