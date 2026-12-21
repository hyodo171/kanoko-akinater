// =============================================
// データベース（SQLite）を開く
//
// SQLite は「1つのファイルにデータを保存するデータベース」。
// 別にサーバーを立てる必要がなく、Node.js 24 に最初から入っている node:sqlite で使える。
// データは、プロジェクト直下の data/app.db に保存される（Git には入れない）。
//
// バックアップは、アプリを止めてから data フォルダをまるごとコピーするだけでよい。
//
// ※ "server-only" を書いたファイルは、ブラウザ用のプログラムから import するとエラーになる。
//   データベースをブラウザから直接さわれないようにするための安全装置。
// =============================================

import "server-only";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

// データを置くフォルダ（プロジェクト直下の data フォルダ）
// process.cwd() は「アプリを起動したフォルダ」（package.json があるフォルダ）
export const DATA_DIR = path.join(process.cwd(), "data");

// データベースのファイル
const DATABASE_FILE = path.join(DATA_DIR, "app.db");

// テーブル（表）の作り。
// 「IF NOT EXISTS」なので、すでにテーブルがあれば何もしない（データは消えない）。
//
// REFERENCES users(id) ON DELETE CASCADE は「users の id を指す。ユーザーが消えたら一緒に消す」という意味。
const CREATE_TABLES_SQL = `
  -- ユーザー（ログインする人）
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL UNIQUE COLLATE NOCASE, -- 大文字・小文字は同じ名前として扱う
    password_hash TEXT NOT NULL,                       -- パスワードそのものではなく、ハッシュを保存する
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- 行ったことある場所（だれが・どの観光地に）
  CREATE TABLE IF NOT EXISTS visits (
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    spot_id    TEXT NOT NULL,                          -- spots.json の id
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, spot_id)                     -- 同じ人が同じ場所を2回登録できない
  );

  -- 投稿
  -- 「既存の観光地への口コミ」なら spot_id、「新しい場所の紹介」なら place_name が入る（どちらか片方だけ）
  CREATE TABLE IF NOT EXISTS posts (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    spot_id    TEXT,
    place_name TEXT,
    place_area TEXT,                                   -- 新しい場所の市区町村（書かなくてもよい）
    body       TEXT NOT NULL,
    image_file TEXT,                                   -- data/uploads に保存した画像のファイル名
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    CHECK ((spot_id IS NULL) <> (place_name IS NULL))  -- 片方だけが入っていること
  );

  -- 投稿に付けたタグ（1つの投稿に複数）
  CREATE TABLE IF NOT EXISTS post_tags (
    post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    tag     TEXT NOT NULL,                             -- tags.ts の12個のどれか
    PRIMARY KEY (post_id, tag)
  );

  -- タグで探すのを速くするための索引
  CREATE INDEX IF NOT EXISTS post_tags_by_tag ON post_tags (tag);

  -- 提案の履歴（診断の結果を、あとから見直せるように保存する）
  -- 回答と結果は、形が複雑なので JSON という文字の形にして1つの列に入れる
  CREATE TABLE IF NOT EXISTS diagnoses (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    answers_json TEXT NOT NULL,                        -- 質問への回答（AnsweredQuestion の配列）
    detail_text  TEXT NOT NULL,                        -- 最後の自由入力（ハッシュタグも含む）
    result_json  TEXT NOT NULL,                        -- 診断の結果（観光地の id・マッチ度・理由など）
    created_at   TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- 「ある人の履歴を新しい順に」を速くするための索引
  CREATE INDEX IF NOT EXISTS diagnoses_by_user ON diagnoses (user_id, id);
`;

// データベースのファイルを開いて、テーブルを用意する
function openDatabase(): DatabaseSync {
  // data フォルダがなければ作る（recursive: true は「途中のフォルダもまとめて作る」）
  fs.mkdirSync(DATA_DIR, { recursive: true });

  const database = new DatabaseSync(DATABASE_FILE);

  // SQLite は、最初は REFERENCES のチェックが切ってあるので、オンにする
  database.exec("PRAGMA foreign_keys = ON;");
  // 読み書きが同時に起きても待たされにくい書き込み方式にする
  database.exec("PRAGMA journal_mode = WAL;");
  // ほかの処理が書き込み中なら、最大5秒待つ
  database.exec("PRAGMA busy_timeout = 5000;");

  database.exec(CREATE_TABLES_SQL);
  return database;
}

// globalThis は「プログラム全体で共有される入れ物」。
// 開発中（npm run dev）はファイルを保存するたびにプログラムが読み込み直されるので、
// 普通の変数に入れておくと、そのたびにデータベースを開き直してしまう。
// globalThis に入れておけば、読み込み直しても同じものを使い回せる。
type GlobalWithDatabase = typeof globalThis & {
  kankoDatabase?: DatabaseSync;
};

// データベースを返す（まだ開いていなければ開く）
export function getDatabase(): DatabaseSync {
  const globalObject = globalThis as GlobalWithDatabase;
  if (globalObject.kankoDatabase === undefined) {
    globalObject.kankoDatabase = openDatabase();
  }
  return globalObject.kankoDatabase;
}

// 「全部成功するか、全部なかったことにするか」のまとまり（トランザクション）で処理を行う。
// 例：投稿を保存したあとタグの保存で失敗したら、投稿の保存も取り消す。
//
// <Result> はジェネリクス。work が返す値の型を、そのまま返すという意味。
export function runInTransaction<Result>(work: () => Result): Result {
  const database = getDatabase();
  database.exec("BEGIN");
  try {
    const result = work();
    database.exec("COMMIT"); // 確定する
    return result;
  } catch (error) {
    database.exec("ROLLBACK"); // 取り消す
    throw error;
  }
}
