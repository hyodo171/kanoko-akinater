// =============================================
// 観光地1か所で見つかったハッシュタグと、見つかった文の一覧
// 結果ページの1位の欄と、ランキングのカードの両方で使う。
// =============================================

import type { HashtagMatch } from "@/lib/hashtags";

type Props = {
  matches: HashtagMatch[]; // 見つかったハッシュタグ（空なら何も表示しない）
};

export default function HashtagMatchList({ matches }: Props) {
  // 1つも見つかっていなければ、何も表示しない（null を返すと何も出ない）
  if (matches.length === 0) {
    return null;
  }

  return (
    <ul className="mt-2 space-y-1">
      {matches.map((match) => (
        <li key={match.hashtag} className="rounded-lg bg-sky-50 p-2 text-sm leading-6 text-sky-900">
          <span className="font-bold">#{match.hashtag}</span>　{match.evidence}
        </li>
      ))}
    </ul>
  );
}
