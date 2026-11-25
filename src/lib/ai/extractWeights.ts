// =============================================
// AI の役割③：利用者が書いた文章から、特徴ごとの「好みの重み」を読み取る
//
// 例: 補足に「海は苦手だけど、温泉でのんびりしたい」→ { sea: -1, relax: 2, ... }
// （単語が含まれているかだけでは「〜は苦手」のような否定がわからないので AI に読んでもらう）
// =============================================

import { z } from "zod";
import type { AnsweredQuestion } from "@/lib/questions";
import { tagList } from "@/lib/tags";
import type { TagWeights } from "@/lib/tags";
import { askAI, describeHistory } from "./common";

// 好みの重み1つ分：-2〜2 の整数
const WeightSchema = z.number().int().min(-2).max(2);

// AI に返してほしい答えの形（12個の特徴それぞれの重み）
const ResponseSchema = z.object({
  history: WeightSchema,
  nature: WeightSchema,
  sea: WeightSchema,
  food: WeightSchema,
  active: WeightSchema,
  relax: WeightSchema,
  indoor: WeightSchema,
  family: WeightSchema,
  art: WeightSchema,
  animal: WeightSchema,
  flower: WeightSchema,
  night: WeightSchema,
});

// 特徴の名前と日本語名の対応を、AI への説明用の文章にする
function describeTagKeys(): string {
  const parts: string[] = [];
  for (const tag of tagList) {
    parts.push(`${tag.key}=${tag.label}`);
  }
  return parts.join("、");
}

const SYSTEM_PROMPT = `あなたは旅行の希望を読み取る係です。
利用者が「補足」や「自由入力」に書いた文章だけを読んで、次の特徴それぞれへの好みを -2〜2 の整数で答えてください。
特徴: ${describeTagKeys()}

- 2 = 強く望んでいる、1 = 少し望んでいる、0 = 文章に書かれていない、-1 = 少し避けたい、-2 = 強く避けたい
- 選択肢の回答は別に計算済みなので、文章に書かれていないことは 0 にする
- 「〜したくない」「〜は苦手」のような否定はマイナスにする`;

// 文章から重みを読み取る。AI が使えなかったときは null を返す。
export async function extractWeightsByAI(
  history: AnsweredQuestion[],
  detailText: string,
): Promise<TagWeights | null> {
  const userMessage = `## 質問・回答・補足
${describeHistory(history)}

## 最後の自由入力
${detailText.trim() === "" ? "（なし）" : detailText}`;

  // AI に聞く（失敗したら null が返ってくる）
  const answer = await askAI(SYSTEM_PROMPT, userMessage, ResponseSchema);
  if (answer === null) {
    return null;
  }

  // 答えを TagWeights の形に詰め直す
  const weights: TagWeights = {};
  for (const tag of tagList) {
    weights[tag.key] = answer[tag.key];
  }
  return weights;
}
