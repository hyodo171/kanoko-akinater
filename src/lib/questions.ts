// =============================================
// 質問データ（src/data/questions.json）を読み込んで、使いやすい形にする
//
// questions.json には2種類の質問がある。
//  - tier: "required" … 最初に必ず聞く質問。選択肢が質問ごとに違う
//                        （例: 誰と行く？ → ひとり / 友達 / 恋人 / 家族）
//  - tier: "deep"     … 「はい〜いいえ」で答える質問。どの特徴を調べるかが tag に書いてある
// このファイルで、どちらも「選択肢（Choice）の一覧を持つ質問」という同じ形にそろえる。
// =============================================

import { z } from "zod";
import questionsJson from "@/data/questions.json";
import { TagKeySchema, TagWeightsSchema } from "./tags";
import type { TagKey, TagWeights } from "./tags";

// ---------- 設定 ----------

// AI が選ぶ「はい〜いいえ」の質問の数（required の質問とは別に数える）
export const MAX_DEEP_QUESTION_COUNT = 7;

// 最後の自由入力の最大文字数
export const MAX_DETAIL_LENGTH = 500;

// 各質問の補足欄の最大文字数
export const MAX_NOTE_LENGTH = 100;

// 補足欄に薄く表示する入力例
export const NOTE_PLACEHOLDER = "例：〇〇は苦手、〇〇があるとうれしい など";

// ---------- 型（データの形）の定義 ----------

// 選択肢1つ分の形
export type Choice = {
  label: string; // 画面に表示する文字（例: "ひとり"）
  value: string; // プログラムの中で使う値（例: "option0", "yes"）
  effect: TagWeights; // 選んだときに足す重み（例: { relax: 1, history: 1 }）
  budget: number | null; // 予算の質問の答え（1〜3）。予算の質問でなければ null
};

// 質問1つ分の形
export type Question = {
  id: string; // 質問を見分けるための名前（例: "r_companion"）
  tier: "required" | "deep"; // 質問の種類
  text: string; // 画面に表示する質問文
  tag: TagKey | null; // 調べる特徴（deep の質問だけ。required は null）
  choices: Choice[]; // 選択肢の一覧
};

// 答え終わった質問1つ分の記録
export type AnsweredQuestion = {
  questionId: string; // どの質問に答えたか（例: "q_sea"）
  answer: string; // 選んだ選択肢の value（例: "yes", "option2"）
  note: string; // 補足欄に書いた文字（空なら ""）
};

// ---------- questions.json の検査表 ----------

// required の質問の選択肢1つ分
const RawOptionSchema = z.object({
  label: z.string(),
  effect: TagWeightsSchema,
  budget: z.number().optional(), // 予算の質問の選択肢だけにある
});

// 質問1つ分（options は required だけ、tag は deep だけにある）
const RawQuestionSchema = z.object({
  id: z.string(),
  tier: z.enum(["required", "deep"]),
  text: z.string(),
  options: z.array(RawOptionSchema).optional(),
  tag: TagKeySchema.optional(),
});

type RawQuestion = z.infer<typeof RawQuestionSchema>;

// ---------- 変換 ----------

// 「はい〜いいえ」の5段階の答えと、その重み
const fiveLevelAnswers = [
  { label: "はい", value: "yes", weight: 2 },
  { label: "多分はい", value: "probablyYes", weight: 1 },
  { label: "どちらでもない", value: "neutral", weight: 0 },
  { label: "多分いいえ", value: "probablyNo", weight: -1 },
  { label: "いいえ", value: "no", weight: -2 },
];

// questions.json の質問1つを、このプログラムで使う Question の形に変換する
function toQuestion(raw: RawQuestion): Question {
  // required の質問：JSON に書いてある選択肢をそのまま使う
  if (raw.tier === "required") {
    const options = raw.options ?? [];
    const choices: Choice[] = [];

    for (let i = 0; i < options.length; i++) {
      choices.push({
        label: options[i].label,
        value: `option${i}`, // 選択肢の番号を値にする（option0, option1, ...）
        effect: options[i].effect,
        budget: options[i].budget ?? null,
      });
    }

    return { id: raw.id, tier: "required", text: raw.text, tag: null, choices };
  }

  // deep の質問：「はい〜いいえ」の5つの選択肢を作る
  const tag = raw.tag;
  if (tag === undefined) {
    // データの書き間違いに気づけるよう、わかりやすいメッセージで止める
    throw new Error(`questions.json の "${raw.id}" に tag がありません`);
  }

  const choices: Choice[] = [];
  for (const answer of fiveLevelAnswers) {
    // 例: tag が "sea" で「はい」なら { sea: 2 }
    const effect: TagWeights = {};
    effect[tag] = answer.weight;

    choices.push({ label: answer.label, value: answer.value, effect, budget: null });
  }

  return { id: raw.id, tier: "deep", text: raw.text, tag, choices };
}

// ---------- データ ----------

// questions.json を検査表でチェックしてから、変換する。
// 形がおかしいと、ここでエラーになって教えてくれる。
export const questions: Question[] = z.array(RawQuestionSchema).parse(questionsJson).map(toQuestion);

// 種類ごとに分けたもの
export const requiredQuestions = questions.filter((q) => q.tier === "required");
export const deepQuestions = questions.filter((q) => q.tier === "deep");

// 1回の診断で出す質問の合計
export const TOTAL_QUESTION_COUNT = requiredQuestions.length + MAX_DEEP_QUESTION_COUNT;

// ---------- データを探すための関数 ----------

// id から質問を探す（見つからなければ undefined）
export function findQuestion(questionId: string): Question | undefined {
  return questions.find((q) => q.id === questionId);
}

// 質問の中から、value が同じ選択肢を探す（見つからなければ undefined）
export function findChoice(question: Question, value: string): Choice | undefined {
  return question.choices.find((c) => c.value === value);
}

// ---------- 次の質問を決めるための関数 ----------

// まだ答えていない required の質問を、順番どおりに1つ返す（全部答えていれば undefined）
export function findNextRequiredQuestion(history: AnsweredQuestion[]): Question | undefined {
  return requiredQuestions.find((question) => {
    const isAnswered = history.some((item) => item.questionId === question.id);
    return !isAnswered;
  });
}

// 次に出してよい deep の質問の候補を返す。
// deep の質問は1つの特徴につき言い方違いで2つずつあるので、
// もう聞いた特徴の質問は候補から外す。決めた数だけ答えていたら空の配列を返す。
export function getDeepQuestionCandidates(history: AnsweredQuestion[]): Question[] {
  // もう聞いた特徴を集める
  const askedTags: TagKey[] = [];
  for (const item of history) {
    const question = findQuestion(item.questionId);
    if (question !== undefined && question.tag !== null) {
      askedTags.push(question.tag);
    }
  }

  // deep の質問を決めた数だけ答えていたら終わり
  if (askedTags.length >= MAX_DEEP_QUESTION_COUNT) {
    return [];
  }

  return deepQuestions.filter((question) => {
    return question.tag !== null && !askedTags.includes(question.tag);
  });
}
