// =============================================
// 投稿の Server Function（投稿する・消す）
// =============================================

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/currentUser";
import { createPost, deletePost, findPostOwner } from "@/lib/db/posts";
import { getText, getTextList } from "@/lib/formData";
import { findExactPlace } from "@/lib/placeMatch";
import { MAX_PLACE_AREA_LENGTH, MAX_PLACE_NAME_LENGTH, MAX_POST_BODY_LENGTH } from "@/lib/postLimits";
import { findSpot, spots } from "@/lib/spots";
import { TagKeySchema } from "@/lib/tags";
import type { TagKey } from "@/lib/tags";
import { deleteImage, saveImage } from "@/lib/uploads";

// 投稿フォームに返す結果の形（エラーの文。成功したときはページを移動するので返さない）
export type PostFormResult = {
  error: string;
};

// 投稿する
export async function submitPost(formData: FormData): Promise<PostFormResult> {
  // だれの投稿かは、ブラウザから受け取らず、ログイン中のユーザーから決める
  const user = await getCurrentUser();
  if (user === null) {
    return { error: "ログインが切れています。ログインし直してください。" };
  }

  // ---------- 場所（既存の観光地か、新しい場所か） ----------

  const placeType = getText(formData, "placeType");
  let spotId: string | null = null;
  let placeName: string | null = null;
  let placeArea: string | null = null;

  if (placeType === "spot") {
    const selectedSpotId = getText(formData, "spotId");
    if (findSpot(selectedSpotId) === undefined) {
      return { error: "観光地を選んでください。" };
    }
    spotId = selectedSpotId;
  } else if (placeType === "new") {
    const name = getText(formData, "placeName").trim();
    const area = getText(formData, "placeArea").trim();
    if (name === "" || name.length > MAX_PLACE_NAME_LENGTH) {
      return { error: `場所の名前を${MAX_PLACE_NAME_LENGTH}文字以内で入力してください。` };
    }
    if (area.length > MAX_PLACE_AREA_LENGTH) {
      return { error: `市区町村は${MAX_PLACE_AREA_LENGTH}文字以内にしてください。` };
    }
    // 候補を選ばなかったけれど、名前がアプリの観光地とそのまま同じなら、その観光地の口コミにする
    // （例: 「長谷寺」と書いて、候補を押さずに投稿した）
    const exactSpot = findExactPlace(name, spots);
    if (exactSpot !== undefined) {
      spotId = exactSpot.id;
    } else {
      placeName = name;
      if (area !== "") {
        placeArea = area;
      }
    }
  } else {
    return { error: "「既存の観光地」か「新しい場所」かを選んでください。" };
  }

  // ---------- 本文 ----------

  const body = getText(formData, "body").trim();
  if (body === "" || body.length > MAX_POST_BODY_LENGTH) {
    return { error: `本文を${MAX_POST_BODY_LENGTH}文字以内で入力してください。` };
  }

  // ---------- タグ（12個のタグに入っているものだけを、重ならないように集める） ----------

  const tags: TagKey[] = [];
  for (const value of getTextList(formData, "tags")) {
    const checked = TagKeySchema.safeParse(value);
    if (checked.success && !tags.includes(checked.data)) {
      tags.push(checked.data);
    }
  }
  if (tags.length === 0) {
    return { error: "タグを1つ以上選んでください。" };
  }

  // ---------- 画像（なくてもよい） ----------

  let imageFile: string | null = null;
  const image = formData.get("image");
  // ファイルを選ばなかったときも、大きさ0のファイルとして届くので、size で確かめる
  if (image instanceof File && image.size > 0) {
    const saved = await saveImage(image);
    if (!saved.ok) {
      return { error: saved.error };
    }
    imageFile = saved.fileName;
  }

  // ---------- 保存 ----------

  let postId: number;
  try {
    postId = createPost({
      userId: user.id,
      spotId: spotId,
      placeName: placeName,
      placeArea: placeArea,
      body: body,
      imageFile: imageFile,
      tags: tags,
    });
  } catch (error) {
    console.error(error);
    // 投稿を保存できなかったら、先に保存した画像も消しておく
    if (imageFile !== null) {
      await deleteImage(imageFile);
    }
    return { error: "保存できませんでした。もう一度試してください。" };
  }

  // 「投稿しました」の画面へ移動する（redirect は try の外で使う）
  redirect(`/posts/done/${postId}`);
}

// 投稿を消す（自分の投稿だけ）
export async function removePost(postId: number): Promise<void> {
  const user = await getCurrentUser();
  if (user === null) {
    throw new Error("ログインが必要です");
  }
  if (!Number.isInteger(postId)) {
    throw new Error("投稿が正しくありません");
  }

  // 消してよいかは、データベースの「投稿した人」で確かめる
  const owner = findPostOwner(postId);
  if (owner === undefined) {
    return; // もう消えている
  }
  if (owner.userId !== user.id) {
    throw new Error("自分の投稿しか消せません");
  }

  deletePost(postId);
  if (owner.imageFile !== null) {
    await deleteImage(owner.imageFile);
  }

  // 投稿の一覧ページを作り直して、消えたことを画面に反映する
  revalidatePath("/posts");
}
