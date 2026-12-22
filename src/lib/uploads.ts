// =============================================
// 投稿の画像を、サーバーの PC のフォルダ（data/uploads）に保存する・読む・消す
//
// 画像は public フォルダには入れない。
//   - ログインしている人だけが見られるようにしたい（app/uploads/[fileName]/route.ts で確かめて配る）
//   - アプリのプログラムと、利用者が送ったファイルを混ぜたくない
// =============================================

import "server-only";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DATA_DIR } from "@/lib/db/database";
import { MAX_IMAGE_BYTES, MAX_IMAGE_MEGABYTES } from "@/lib/postLimits";

// 画像を置くフォルダ
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

// 保存できる画像の種類（拡張子）と、ブラウザに伝える種類（Content-Type）
type ImageExtension = "jpg" | "png" | "webp";
const CONTENT_TYPES: Record<ImageExtension, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

// 保存するファイル名の形（ランダムな UUID + 拡張子）。
// 読むときにこの形かを確かめて、「../../」などでほかのフォルダのファイルを読まれないようにする。
const IMAGE_FILE_NAME_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

// 画像を保存した結果。
// 成功（ok: true）ならファイル名、失敗（ok: false）ならエラーの文を持つ。
// 「|」は「どちらかの形」という意味（ok を見れば、どちらの形かが分かる）。
export type SaveImageResult = { ok: true; fileName: string } | { ok: false; error: string };

// ファイルの先頭の数バイトを見て、本当に画像かどうか（どの種類か）を調べる。
// ファイル名の拡張子やブラウザの申告は書き換えられるので、中身で判断する。
function detectImageExtension(bytes: Uint8Array): ImageExtension | null {
  // JPEG は FF D8 FF で始まる
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpg";
  }

  // PNG は 89 50 4E 47 0D 0A 1A 0A で始まる
  const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length >= pngSignature.length) {
    let isPng = true;
    for (let i = 0; i < pngSignature.length; i++) {
      if (bytes[i] !== pngSignature[i]) {
        isPng = false;
      }
    }
    if (isPng) {
      return "png";
    }
  }

  // WebP は "RIFF" で始まり、8バイト目から "WEBP" が続く
  if (bytes.length >= 12) {
    const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    if (riff === "RIFF" && webp === "WEBP") {
      return "webp";
    }
  }

  return null;
}

// 画像を保存する
export async function saveImage(file: File): Promise<SaveImageResult> {
  if (file.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: `画像は${MAX_IMAGE_MEGABYTES}MBまでにしてください。` };
  }

  // ファイルの中身をバイトの並びとして読む
  const bytes = new Uint8Array(await file.arrayBuffer());
  const extension = detectImageExtension(bytes);
  if (extension === null) {
    return { ok: false, error: "画像は JPEG・PNG・WebP のどれかにしてください。" };
  }

  // ファイル名は、送られてきた名前を使わず、ランダムに付け直す（同じ名前の上書きや、変な名前を防ぐ）
  const fileName = `${randomUUID()}.${extension}`;
  await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.promises.writeFile(path.join(UPLOAD_DIR, fileName), bytes);

  return { ok: true, fileName: fileName };
}

// 読んだ画像の形。
// Uint8Array<ArrayBuffer> は「普通のメモリに入ったバイトの並び」という意味で、Response にそのまま渡せる形。
type LoadedImage = {
  bytes: Uint8Array<ArrayBuffer>;
  contentType: string;
};

// 画像を読む。ファイル名がおかしい・ファイルがないときは null を返す。
export async function readImage(fileName: string): Promise<LoadedImage | null> {
  const match = IMAGE_FILE_NAME_PATTERN.exec(fileName);
  if (match === null) {
    return null;
  }
  const extension = match[1] as ImageExtension; // 上の形のチェックで、3種類のどれかだと分かっている

  try {
    const data = await fs.promises.readFile(path.join(UPLOAD_DIR, fileName));
    return { bytes: new Uint8Array(data), contentType: CONTENT_TYPES[extension] };
  } catch {
    return null; // ファイルがない など
  }
}

// 画像を消す（もうなければ何もしない）
export async function deleteImage(fileName: string): Promise<void> {
  if (!IMAGE_FILE_NAME_PATTERN.test(fileName)) {
    return;
  }
  // force: true は「ファイルがなくてもエラーにしない」という意味
  await fs.promises.rm(path.join(UPLOAD_DIR, fileName), { force: true });
}
