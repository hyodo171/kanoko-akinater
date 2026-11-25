// =============================================
// 質問と回答の選択肢のデータ
// =============================================

// ---------- 型（データの形）の定義 ----------

// 観光地の「特徴」の名前の一覧。
// 質問と観光地は、この名前を使って結びつける。
export type TraitKey =
  | "history" // 歴史
  | "nature" // 自然
  | "food" // グルメ
  | "onsen" // 温泉
  | "city" // 都会
  | "sea" // 海
  | "art" // アート
  | "activity" // 体を動かす
  | "quiet" // 静か
  | "warm"; // 暖かい

// 回答の値。この5つ以外の文字は入れられない。
export type AnswerValue = "yes" | "probablyYes" | "neutral" | "probablyNo" | "no";

// 回答の選択肢1つ分の形
export type AnswerOption = {
  label: string; // 画面に表示する文字
  value: AnswerValue; // プログラムの中で使う値
  weight: number; // 点数計算で使う重み
};

// 質問1つ分の形
export type Question = {
  id: string; // 質問を見分けるための名前
  text: string; // 画面に表示する質問文
  trait: TraitKey; // この質問で調べる特徴
  notePlaceholder: string; // 補足欄に薄く表示する入力例
};

// 答え終わった質問1つ分の記録
export type AnsweredQuestion = {
  questionId: string; // どの質問に答えたか（例: "q4"）
  answer: AnswerValue; // 選んだ回答
  note: string; // 補足欄に書いた文字（空なら ""）
};

// ---------- データ ----------

// 1回の診断で出す質問の数（全10問の中から、AI がこの数だけ選ぶ）
export const MAX_QUESTION_COUNT = 7;

// 最後の自由入力の最大文字数
export const MAX_DETAIL_LENGTH = 500;

// 各質問の補足欄の最大文字数
export const MAX_NOTE_LENGTH = 100;

// 特徴の一覧と日本語名（AI への説明や、結果画面の表示に使う）
export const traitList: { key: TraitKey; label: string }[] = [
  { key: "history", label: "歴史" },
  { key: "nature", label: "自然" },
  { key: "food", label: "グルメ" },
  { key: "onsen", label: "温泉" },
  { key: "city", label: "都会" },
  { key: "sea", label: "海" },
  { key: "art", label: "アート" },
  { key: "activity", label: "体を動かす" },
  { key: "quiet", label: "静か" },
  { key: "warm", label: "暖かい" },
];

export const answerOptions: AnswerOption[] = [
  { label: "はい", value: "yes", weight: 2 },
  { label: "多分はい", value: "probablyYes", weight: 1 },
  { label: "どちらでもない", value: "neutral", weight: 0 },
  { label: "多分いいえ", value: "probablyNo", weight: -1 },
  { label: "いいえ", value: "no", weight: -2 },
];

export const questions: Question[] = [
  {
    id: "q1",
    text: "歴史的な場所に興味がありますか？",
    trait: "history",
    notePlaceholder: "例：お寺より神社が好き、世界遺産に行ってみたい",
  },
  {
    id: "q2",
    text: "山や森など、自然の絶景を見たいですか？",
    trait: "nature",
    notePlaceholder: "例：滝や湖が見たい、紅葉の季節に行きたい",
  },
  {
    id: "q3",
    text: "ご当地グルメを旅の目的にしたいですか？",
    trait: "food",
    notePlaceholder: "例：海鮮やラーメンが食べたい、食べ歩きがしたい",
  },
  {
    id: "q4",
    text: "温泉でゆっくりしたいですか？",
    trait: "onsen",
    notePlaceholder: "例：にごり湯に入りたい、日帰りで行ける温泉がいい",
  },
  {
    id: "q5",
    text: "都会の街歩きやショッピングを楽しみたいですか？",
    trait: "city",
    notePlaceholder: "例：夜景が見たい、テーマパークにも行きたい",
  },
  {
    id: "q6",
    text: "海を見たい・海で遊びたいですか？",
    trait: "sea",
    notePlaceholder: "例：ビーチで泳ぎたい、シュノーケリングがしたい",
  },
  {
    id: "q7",
    text: "美術館やアートに触れたいですか？",
    trait: "art",
    notePlaceholder: "例：現代アートが好き、庭園も見たい",
  },
  {
    id: "q8",
    text: "たくさん歩いたり体を動かしたりしたいですか？",
    trait: "activity",
    notePlaceholder: "例：登山やハイキングがしたい、サイクリングもいい",
  },
  {
    id: "q9",
    text: "人の少ない静かな場所が好きですか？",
    trait: "quiet",
    notePlaceholder: "例：島でのんびりしたい、星空が見たい",
  },
  {
    id: "q10",
    text: "暖かい南の地域に行きたいですか？",
    trait: "warm",
    notePlaceholder: "例：雪が見たい、涼しい所で過ごしたい",
  },
];

// ---------- データを探すための関数 ----------

// id から質問を探す（見つからなければ undefined）
export function findQuestion(questionId: string): Question | undefined {
  return questions.find((q) => q.id === questionId);
}

// 回答の値（"yes" など）から選択肢を探す（見つからなければ undefined）
export function findAnswerOption(answer: AnswerValue): AnswerOption | undefined {
  return answerOptions.find((o) => o.value === answer);
}
