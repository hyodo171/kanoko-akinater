// =============================================
// パスワードを「ハッシュ」にして保存し、ログインのときに照らし合わせる
//
// ハッシュは、パスワードから作る「元に戻せない文字列」。
// データベースが盗まれても、パスワードそのものは分からないようにするため、パスワードは必ずハッシュで保存する。
//
// ここでは Node.js に最初から入っている scrypt という方式を使う。
// わざと計算に時間がかかるように作られていて、総当たりでパスワードを当てにくい。
//
// 保存する形: "scrypt:ソルト:ハッシュ"（ソルトは、人ごとに変えるランダムな値）
// =============================================

import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// ハッシュの長さ（バイト）
const KEY_LENGTH = 64;
// ソルトの長さ（バイト）
const SALT_LENGTH = 16;

// scrypt で計算する。
// scrypt は「終わったら関数を呼んでくれる」昔ながらの書き方なので、
// new Promise で包んで、await で待てる形にしている。
function runScrypt(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, (error, derivedKey) => {
      if (error) {
        reject(error); // 失敗を知らせる
      } else {
        resolve(derivedKey); // 結果を返す
      }
    });
  });
}

// パスワードをハッシュにする（新規登録のときに使う）
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH);
  const hash = await runScrypt(password, salt);
  return `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`;
}

// パスワードが、保存してあるハッシュと合っているかを返す（ログインのときに使う）。
//
// storedHash が null（そのユーザー名が存在しない）のときも、同じように計算してから false を返す。
// すぐに false を返すと、返事の速さから「そのユーザー名が存在するか」が分かってしまうため。
export async function verifyPassword(password: string, storedHash: string | null): Promise<boolean> {
  if (storedHash === null) {
    await runScrypt(password, randomBytes(SALT_LENGTH));
    return false;
  }

  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }

  const salt = Buffer.from(parts[1], "hex");
  const expectedHash = Buffer.from(parts[2], "hex");
  const actualHash = await runScrypt(password, salt);

  // timingSafeEqual は、かかる時間が変わらない方法で比べる（長さが違うとエラーになるので先に確かめる）
  if (actualHash.length !== expectedHash.length) {
    return false;
  }
  return timingSafeEqual(actualHash, expectedHash);
}
