// =============================================
// ログイン状態を表す「JWT」を作る・確かめる
//
// JWT は「中身 + 署名」でできた文字列。
// サーバーだけが知っている秘密の鍵（SESSION_SECRET）で署名するので、
// 利用者が中身（だれとしてログインしているか）を書き換えると、署名が合わなくなって見破れる。
// ログインに成功したら JWT を cookie に入れて渡し、次からのアクセスでは cookie の JWT を確かめる。
//
// ※ このファイルは proxy.ts からも使うので、cookies() などは使わず、文字列を作る・確かめるだけにしている。
//
// .env.local に書く設定:
//   SESSION_SECRET=...   ← 32文字以上のランダムな文字（作り方は .env.example を参照）
// =============================================

import { jwtVerify, SignJWT } from "jose";

// JWT を入れる cookie の名前
export const SESSION_COOKIE_NAME = "session";

// ログインしたままでいられる日数
export const SESSION_DAYS = 7;

// 秘密の鍵を読み込む。設定されていない・短すぎるときは、はっきりエラーにする
// （短い鍵や空の鍵で動いてしまうと、JWT を偽造されるおそれがあるため）
function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET ?? "";
  if (secret.length < 32) {
    throw new Error("SESSION_SECRET が設定されていないか、短すぎます。.env.local に32文字以上で設定してください。");
  }
  // jose は文字ではなくバイトの並びで鍵を受け取るので、変換する
  return new TextEncoder().encode(secret);
}

// ユーザーの id を入れた JWT を作る
export async function createSessionToken(userId: number): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" }) // 署名の方式
    .setSubject(String(userId)) // sub（だれの JWT か）にユーザーの id を入れる
    .setIssuedAt() // 作った日時
    .setExpirationTime(`${SESSION_DAYS}d`) // 有効期限
    .sign(getSecretKey());
}

// JWT を確かめて、ユーザーの id を返す。
// JWT がない・偽物・期限切れのときは null を返す。
export async function readSessionToken(token: string | undefined): Promise<number | null> {
  if (token === undefined || token === "") {
    return null;
  }

  // 鍵の読み込みは try の外で行う（設定し忘れは、ログインしていない扱いにせず、エラーで気づけるようにする）
  const secretKey = getSecretKey();

  try {
    const { payload } = await jwtVerify(token, secretKey, { algorithms: ["HS256"] });
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      return null;
    }
    return userId;
  } catch {
    // 署名が合わない・期限切れ など
    return null;
  }
}
