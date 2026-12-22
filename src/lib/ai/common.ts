// =============================================
// AI に質問するための共通の入り口（askAI）と、AI に渡す説明文を作る関数
//
// AI は次の順番で試す。どれかが答えてくれたら、それを使う。
//   1. ローカル LLM（.env.local に LLM_BASE_URL があるとき）
//   2. Google Gemini（.env.local に GEMINI_API_KEY があるとき）
//   どれもダメなら null を返す（呼び出した側がルールの計算に切り替える）。
//
// ※ このフォルダのファイルはサーバーだけで使う。
//   APIキーをブラウザに渡さないため、"use client" のファイルから直接 import しないこと。
// =============================================

import { z } from "zod";
import { findChoice, findQuestion } from "@/lib/questions";
import type { AnsweredQuestion } from "@/lib/questions";
import { getBudgetLabel } from "@/lib/budget";
import type { Spot } from "@/lib/spots";
import { tagList } from "@/lib/tags";
import type { TagWeights } from "@/lib/tags";
import { askGemini, isGeminiConfigured } from "./providers/gemini";
import { askLocalLlm, isLocalLlmConfigured } from "./providers/localLlm";

// AI の提供元1つ分の形
type Provider = {
  name: string; // ログに出す名前
  isConfigured: () => boolean; // 設定がされているか
  ask: (systemPrompt: string, userMessage: string, jsonSchema: Record<string, unknown>) => Promise<string>;
};

// 試す順番に並べた、AI の提供元の一覧
const providers: Provider[] = [
  { name: "ローカル LLM", isConfigured: isLocalLlmConfigured, ask: askLocalLlm },
  { name: "Gemini", isConfigured: isGeminiConfigured, ask: askGemini },
];

// ---------- AI に質問して、決まった形の答えをもらう ----------

// systemPrompt: AI の役割の説明
// userMessage: AI に渡す情報（回答や観光地の一覧など）
// schema: 返してほしい答えの形（zod の検査表）
//
// 成功したら、検査表どおりの形の答えを返す。失敗したら null を返す。
//
// <Schema extends z.ZodType> は「ジェネリクス」という書き方。
// 「どんな検査表でも受け取れて、その検査表に合った型の答えを返す」という意味。
export async function askAI<Schema extends z.ZodType>(
  systemPrompt: string,
  userMessage: string,
  schema: Schema,
): Promise<z.infer<Schema> | null> {
  // zod の検査表を、AI が読める「JSON Schema」という形に変換する
  const jsonSchema = z.toJSONSchema(schema);
  delete jsonSchema.$schema; // AI には不要な項目なので消しておく

  for (const provider of providers) {
    if (!provider.isConfigured()) {
      continue; // 設定されていない提供元は飛ばす
    }

    try {
      const startTime = Date.now();
      const text = await provider.ask(systemPrompt, userMessage, jsonSchema);

      // JSON を読み取って、検査表どおりの形かチェックする
      const checked = schema.safeParse(JSON.parse(text));
      if (checked.success) {
        console.log(`[AI] ${provider.name} が答えました（${Date.now() - startTime}ミリ秒）`);
        return checked.data; // 成功！
      }
      console.warn(`[AI] ${provider.name} の答えの形が違いました`);
    } catch (error) {
      // 時間切れ・通信エラー・サーバーが起動していない など
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`[AI] ${provider.name} を使えませんでした（${message.slice(0, 120)}）`);
    }
  }

  console.warn("[AI] 使える AI がなかったので、ルールで計算します");
  return null;
}

// ---------- AI に渡す説明文を作る関数 ----------

// 観光地1か所の特徴を文章にする
// 例: "歴史3 自然1 海0 ..."
function describeTags(spot: Spot): string {
  const parts: string[] = [];
  for (const tag of tagList) {
    parts.push(`${tag.label}${spot.tags[tag.key]}`);
  }
  return parts.join(" ");
}

// 観光地の一覧を、AI が読みやすい文章にする
// （送る量が多いと遅くなるので、全部の観光地ではなく、絞った一覧を渡す）
export function describeSpots(spotList: Spot[]): string {
  const lines: string[] = [];
  for (const spot of spotList) {
    lines.push(
      `- id: ${spot.id} / ${spot.name}（${spot.area}・${spot.genreLabel}）: ${spot.summary} ` +
        `/ 費用${getBudgetLabel(spot.budget)} / 特徴の強さ(0〜3): ${describeTags(spot)}`,
    );
  }
  return lines.join("\n");
}

// これまでの質問と回答を、AI が読みやすい文章にする
export function describeHistory(history: AnsweredQuestion[]): string {
  if (history.length === 0) {
    return "（まだ回答はありません）";
  }

  const lines: string[] = [];
  for (const item of history) {
    const question = findQuestion(item.questionId);
    if (question === undefined) {
      continue;
    }
    const choice = findChoice(question, item.answer);
    if (choice === undefined) {
      continue;
    }

    let line = `- 質問「${question.text}」→ 回答「${choice.label}」`;
    if (item.note.trim() !== "") {
      line += ` / 補足「${item.note}」`;
    }
    lines.push(line);
  }
  return lines.join("\n");
}

// 重みを「海+2、グルメ-1」のような文章にする（0 は省く）
export function describeWeights(weights: TagWeights): string {
  const parts: string[] = [];
  for (const tag of tagList) {
    const value = weights[tag.key] ?? 0;
    if (value > 0) {
      parts.push(`${tag.label}+${value}`);
    }
    if (value < 0) {
      parts.push(`${tag.label}${value}`);
    }
  }
  if (parts.length === 0) {
    return "（はっきりした好みなし）";
  }
  return parts.join("、");
}

// 予算を文章にする
export function describeBudget(budget: number | null): string {
  if (budget === null) {
    return "特に決めていない";
  }
  return `${getBudgetLabel(budget)}（費用の目安 1〜3 のうち ${budget} まで）`;
}
