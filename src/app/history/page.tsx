// =============================================
// 提案の履歴ページ（URL: /history）
// これまでの診断で提案された旅行先を、新しい順に一覧にする。
// =============================================

import Link from "next/link";
import { primaryButton } from "@/components/buttonStyles";
import HistoryCard from "@/components/HistoryCard";
import { requireUser } from "@/lib/auth/currentUser";
import { listDiagnoses } from "@/lib/db/diagnoses";

export default async function HistoryPage() {
  const user = await requireUser();
  const diagnoses = listDiagnoses(user.id);

  return (
    <main className="flex-1 bg-slate-100 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold text-slate-900">提案の履歴</h1>
          <Link href="/diagnosis" className={primaryButton}>
            新しく診断する
          </Link>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          これまでに提案された旅行先です。開くと、そのときの地図やランキングをもう一度見られます。
        </p>

        <div className="mt-6 grid gap-3">
          {diagnoses.length === 0 && (
            <p className="rounded-3xl bg-white p-8 text-center text-slate-600 shadow-sm">
              まだ提案の履歴がありません。診断をすると、ここに残ります。
            </p>
          )}
          {diagnoses.map((saved) => (
            <HistoryCard key={saved.id} saved={saved} showDelete={true} />
          ))}
        </div>
      </div>
    </main>
  );
}
